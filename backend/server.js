import express from 'express';
import multer from 'multer';
import { parse } from 'csv-parse/sync';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 3001;

// Enable CORS for frontend with proper configuration
// In development, allow all origins; in production, specify allowed origins
const corsOptions = {
  origin: process.env.NODE_ENV === 'production' 
    ? ['http://localhost:5173', 'http://localhost:3000'] // Add your production domain here
    : true, // Allow all origins in development
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
  optionsSuccessStatus: 200 // Some legacy browsers (IE11, various SmartTVs) choke on 204
};

app.use(cors(corsOptions));

app.use(express.json());

// Configure multer for file uploads (store in memory)
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'), false);
    }
  }
});

// Campaign summary endpoint
app.post('/api/upload-csv', upload.single('csvFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No CSV file uploaded' });
    }

    // Parse CSV from buffer
    const csvContent = req.file.buffer.toString('utf-8');
    const records = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true
    });

    if (records.length === 0) {
      return res.status(400).json({ error: 'CSV file is empty or has no valid data' });
    }

    // Generate analytics
    const analytics = generateAnalytics(records);
    
    // Generate chart data for visualizations
    const chartData = generateChartData(records);

    // Generate content type data (top 5 for each type)
    const contentTypes = generateContentTypeData(records);

    res.json({
      success: true,
      analytics: analytics,
      charts: chartData,
      contentTypes: contentTypes,
      totalRecords: records.length
    });

  } catch (error) {
    console.error('Error processing CSV:', error);
    res.status(500).json({ 
      error: 'Error processing CSV file', 
      message: error.message 
    });
  }
});

// Helper function to generate basic statistics for context
function generateBasicStats(records) {
  const columns = Object.keys(records[0] || {});
  
  const dateColumns = columns.filter(col => 
    col.toLowerCase().includes('date') || 
    col.toLowerCase().includes('time')
  );
  
  const numericColumns = columns.filter(col => {
    const sampleValue = records[0]?.[col];
    return !isNaN(parseFloat(sampleValue)) && isFinite(sampleValue);
  });

  const stats = {
    totalRecords: records.length,
    columns: columns,
    numericColumns: numericColumns,
    dateColumns: dateColumns,
    dateRange: null,
    metrics: {}
  };

  // Calculate date range
  if (dateColumns.length > 0) {
    const dates = records
      .map(record => {
        for (const dateCol of dateColumns) {
          const date = new Date(record[dateCol]);
          if (!isNaN(date.getTime())) return date;
        }
        return null;
      })
      .filter(date => date !== null);
    
    if (dates.length > 0) {
      dates.sort((a, b) => a - b);
      stats.dateRange = {
        start: dates[0].toISOString().split('T')[0],
        end: dates[dates.length - 1].toISOString().split('T')[0]
      };
    }
  }

  // Calculate basic metrics
  numericColumns.forEach(col => {
    const values = records
      .map(record => parseFloat(record[col]))
      .filter(val => !isNaN(val));
    
    if (values.length > 0) {
      const sum = values.reduce((a, b) => a + b, 0);
      const avg = sum / values.length;
      const min = Math.min(...values);
      const max = Math.max(...values);
      
      stats.metrics[col] = {
        sum: parseFloat(sum.toFixed(2)),
        average: parseFloat(avg.toFixed(2)),
        min: parseFloat(min.toFixed(2)),
        max: parseFloat(max.toFixed(2)),
        count: values.length
      };
    }
  });

  return stats;
}

// Generate analytics that answer "Did it work?" and "What drove results?"
function generateAnalytics(records) {
  const basicStats = generateBasicStats(records);
  const columns = Object.keys(records[0] || {});
  
  // Identify key columns
  const channelColumns = columns.filter(col => 
    col.toLowerCase().includes('channel') || 
    col.toLowerCase().includes('source') ||
    col.toLowerCase().includes('platform')
  );
  
  const metricColumns = columns.filter(col => {
    const lower = col.toLowerCase();
    return lower.includes('revenue') || 
           lower.includes('spend') || 
           lower.includes('cost') ||
           lower.includes('conversion') ||
           lower.includes('click') ||
           lower.includes('impression') ||
           lower.includes('engagement') ||
           lower.includes('roi') ||
           lower.includes('roas');
  });

  // Answer: "Did it work?"
  const didItWork = analyzePerformance(records, basicStats, metricColumns);
  
  // Answer: "What drove results?"
  const whatDroveResults = analyzeDrivers(records, basicStats, channelColumns, metricColumns);

  return {
    didItWork: didItWork,
    whatDroveResults: whatDroveResults,
    basicStats: basicStats
  };
}

// Analyze if the campaign worked
function analyzePerformance(records, basicStats, metricColumns) {
  const results = {
    verdict: '',
    keyMetrics: [],
    performance: {}
  };

  // Calculate totals and averages for key metrics
  metricColumns.forEach(col => {
    const values = records
      .map(r => parseFloat(r[col]))
      .filter(v => !isNaN(v));
    
    if (values.length > 0) {
      const sum = values.reduce((a, b) => a + b, 0);
      const avg = sum / values.length;
      const max = Math.max(...values);
      const min = Math.min(...values);
      
      results.performance[col] = {
        total: parseFloat(sum.toFixed(2)),
        average: parseFloat(avg.toFixed(2)),
        max: parseFloat(max.toFixed(2)),
        min: parseFloat(min.toFixed(2)),
        count: values.length
      };
      
      results.keyMetrics.push({
        metric: col,
        value: parseFloat(sum.toFixed(2)),
        average: parseFloat(avg.toFixed(2))
      });
    }
  });

  // Determine verdict based on metrics
  const revenueCol = metricColumns.find(col => col.toLowerCase().includes('revenue'));
  const spendCol = metricColumns.find(col => col.toLowerCase().includes('spend') || col.toLowerCase().includes('cost'));
  
  if (revenueCol && spendCol) {
    const revenue = results.performance[revenueCol]?.total || 0;
    const spend = results.performance[spendCol]?.total || 0;
    const roi = spend > 0 ? ((revenue - spend) / spend * 100) : 0;
    
    if (roi > 0) {
      results.verdict = `Campaign was successful with ${roi.toFixed(1)}% ROI. Generated $${revenue.toFixed(2)} in revenue from $${spend.toFixed(2)} in spend.`;
    } else {
      results.verdict = `Campaign did not meet ROI targets. Generated $${revenue.toFixed(2)} in revenue from $${spend.toFixed(2)} in spend (${roi.toFixed(1)}% ROI).`;
    }
  } else if (revenueCol) {
    const revenue = results.performance[revenueCol]?.total || 0;
    results.verdict = `Campaign generated $${revenue.toFixed(2)} in total revenue.`;
  } else if (metricColumns.length > 0) {
    const topMetric = results.keyMetrics[0];
    results.verdict = `Campaign performance: ${topMetric.metric} reached ${topMetric.value} (avg: ${topMetric.average}).`;
  } else {
    results.verdict = `Campaign processed ${basicStats.totalRecords} records. Analyze specific metrics to determine success.`;
  }

  return results;
}

// Analyze what drove results
function analyzeDrivers(records, basicStats, channelColumns, metricColumns) {
  const drivers = {
    topChannels: [],
    topMetrics: [],
    insights: []
  };

  // Analyze by channel if available
  if (channelColumns.length > 0) {
    const channelCol = channelColumns[0];
    const channelGroups = {};
    
    records.forEach(record => {
      const channel = record[channelCol] || 'Unknown';
      if (!channelGroups[channel]) {
        channelGroups[channel] = { count: 0, metrics: {} };
      }
      channelGroups[channel].count++;
      
      metricColumns.forEach(metricCol => {
        const value = parseFloat(record[metricCol]);
        if (!isNaN(value)) {
          if (!channelGroups[channel].metrics[metricCol]) {
            channelGroups[channel].metrics[metricCol] = 0;
          }
          channelGroups[channel].metrics[metricCol] += value;
        }
      });
    });

    // Sort channels by performance
    const channelPerformance = Object.entries(channelGroups).map(([channel, data]) => {
      const totalValue = Object.values(data.metrics).reduce((a, b) => a + b, 0);
      return {
        channel: channel,
        records: data.count,
        totalValue: parseFloat(totalValue.toFixed(2)),
        metrics: data.metrics
      };
    }).sort((a, b) => b.totalValue - a.totalValue);

    drivers.topChannels = channelPerformance.slice(0, 5);
    
    if (channelPerformance.length > 0) {
      const topChannel = channelPerformance[0];
      drivers.insights.push(`${topChannel.channel} was the top performing channel with ${topChannel.records} records and total value of ${topChannel.totalValue}.`);
    }
  }

  // Identify top performing metrics
  const metricTotals = {};
  metricColumns.forEach(col => {
    const values = records
      .map(r => parseFloat(r[col]))
      .filter(v => !isNaN(v));
    
    if (values.length > 0) {
      metricTotals[col] = values.reduce((a, b) => a + b, 0);
    }
  });

  drivers.topMetrics = Object.entries(metricTotals)
    .map(([metric, total]) => ({ metric, total: parseFloat(total.toFixed(2)) }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  return drivers;
}

// Generate chart data for 2 visualizations
function generateChartData(records) {
  const columns = Object.keys(records[0] || {});
  
  // Find date column
  const dateColumn = columns.find(col => 
    col.toLowerCase().includes('date') || 
    col.toLowerCase().includes('time')
  );
  
  // Find numeric/metric columns
  const numericColumns = columns.filter(col => {
    const sampleValue = records[0]?.[col];
    return !isNaN(parseFloat(sampleValue)) && isFinite(parseFloat(sampleValue));
  });

  // Chart 1: Time Series - Performance over time
  const timeSeriesData = generateTimeSeriesChart(records, dateColumn, numericColumns);
  
  // Chart 2: Channel/Source Performance or Top Metrics Comparison
  const channelColumn = columns.find(col => 
    col.toLowerCase().includes('channel') || 
    col.toLowerCase().includes('source') ||
    col.toLowerCase().includes('platform')
  );
  
  const comparisonData = channelColumn 
    ? generateChannelComparisonChart(records, channelColumn, numericColumns)
    : generateMetricComparisonChart(records, numericColumns);

  return {
    chart1: timeSeriesData,
    chart2: comparisonData
  };
}

// Generate time series chart data
function generateTimeSeriesChart(records, dateColumn, numericColumns) {
  if (!dateColumn || numericColumns.length === 0) {
    return {
      type: 'line',
      title: 'Performance Over Time',
      data: [],
      xAxis: 'date',
      yAxis: 'value',
      message: 'Date column or numeric columns not found for time series chart'
    };
  }

  const timeGroups = {};
  const primaryMetric = numericColumns[0]; // Use first numeric column as primary metric

  records.forEach(record => {
    const dateStr = record[dateColumn];
    if (!dateStr) return;
    
    // Try to parse date and format
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return;
    
    const dateKey = date.toISOString().split('T')[0]; // YYYY-MM-DD
    if (!timeGroups[dateKey]) {
      timeGroups[dateKey] = { date: dateKey, value: 0, count: 0 };
    }
    
    const value = parseFloat(record[primaryMetric]);
    if (!isNaN(value)) {
      timeGroups[dateKey].value += value;
      timeGroups[dateKey].count++;
    }
  });

  const chartData = Object.values(timeGroups)
    .map(item => ({
      date: item.date,
      value: parseFloat((item.value / item.count).toFixed(2)) // Average per day
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    type: 'line',
    title: `${primaryMetric} Over Time`,
    data: chartData,
    xAxis: 'date',
    yAxis: 'value',
    metric: primaryMetric
  };
}

// Generate channel comparison chart
function generateChannelComparisonChart(records, channelColumn, numericColumns) {
  if (numericColumns.length === 0) {
    return {
      type: 'bar',
      title: 'Channel Performance',
      data: [],
      message: 'No numeric columns found for comparison'
    };
  }

  const primaryMetric = numericColumns[0];
  const channelGroups = {};

  records.forEach(record => {
    const channel = record[channelColumn] || 'Unknown';
    if (!channelGroups[channel]) {
      channelGroups[channel] = { channel, value: 0, count: 0 };
    }
    
    const value = parseFloat(record[primaryMetric]);
    if (!isNaN(value)) {
      channelGroups[channel].value += value;
      channelGroups[channel].count++;
    }
  });

  const chartData = Object.values(channelGroups)
    .map(item => ({
      name: item.channel,
      value: parseFloat((item.value / item.count).toFixed(2))
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10); // Top 10 channels

  return {
    type: 'bar',
    title: `${primaryMetric} by Channel`,
    data: chartData,
    xAxis: 'name',
    yAxis: 'value',
    metric: primaryMetric
  };
}

// Generate metric comparison chart (fallback if no channel column)
function generateMetricComparisonChart(records, numericColumns) {
  const metricTotals = {};

  numericColumns.forEach(col => {
    const values = records
      .map(r => parseFloat(r[col]))
      .filter(v => !isNaN(v));
    
    if (values.length > 0) {
      metricTotals[col] = values.reduce((a, b) => a + b, 0);
    }
  });

  const chartData = Object.entries(metricTotals)
    .map(([name, value]) => ({
      name: name,
      value: parseFloat(value.toFixed(2))
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);

  return {
    type: 'bar',
    title: 'Top Metrics Comparison',
    data: chartData,
    xAxis: 'name',
    yAxis: 'value'
  };
}

// Generate content type data (top 5 for reel, carousel, video)
function generateContentTypeData(records) {
  const columns = Object.keys(records[0] || {});
  
  // Find content type column (could be 'type', 'content_type', 'format', 'media_type', etc.)
  const contentTypeColumn = columns.find(col => {
    const lower = col.toLowerCase();
    return lower.includes('type') && 
           (lower.includes('content') || lower.includes('media') || lower.includes('format') || lower === 'type');
  });
  
  // Find performance metric columns
  const numericColumns = columns.filter(col => {
    const sampleValue = records[0]?.[col];
    return !isNaN(parseFloat(sampleValue)) && isFinite(parseFloat(sampleValue));
  });
  
  // If no explicit content type column, try to infer from other columns
  let contentTypes = {};
  
  if (contentTypeColumn) {
    // Group by explicit content type column
    records.forEach(record => {
      const type = (record[contentTypeColumn] || '').toLowerCase().trim();
      if (!type) return;
      
      // Normalize content type names
      let normalizedType = '';
      if (type.includes('reel') || type === 'reel') {
        normalizedType = 'reel';
      } else if (type.includes('carousel') || type === 'carousel') {
        normalizedType = 'carousel';
      } else if (type.includes('video') || type === 'video') {
        normalizedType = 'video';
      } else {
        normalizedType = type; // Keep original if doesn't match
      }
      
      if (!contentTypes[normalizedType]) {
        contentTypes[normalizedType] = [];
      }
      
      // Calculate performance score (sum of all numeric metrics)
      const performanceScore = numericColumns.reduce((sum, col) => {
        const value = parseFloat(record[col]) || 0;
        return sum + value;
      }, 0);
      
      contentTypes[normalizedType].push({
        ...record,
        performanceScore: parseFloat(performanceScore.toFixed(2))
      });
    });
  } else {
    // Try to infer from column names or values
    // Look for columns that might contain content type info
    const possibleTypeColumns = columns.filter(col => {
      const lower = col.toLowerCase();
      return lower.includes('format') || lower.includes('media') || 
             lower.includes('creative') || lower.includes('post');
    });
    
    // If still no column, create a default grouping
    if (possibleTypeColumns.length === 0) {
      // Group all records as 'all' type
      const performanceScore = numericColumns.reduce((sum, col) => {
        const value = parseFloat(records[0]?.[col]) || 0;
        return sum + value;
      }, 0);
      
      contentTypes['all'] = records.map(record => ({
        ...record,
        performanceScore: parseFloat(performanceScore.toFixed(2))
      }));
    } else {
      // Use first possible type column
      const typeCol = possibleTypeColumns[0];
      records.forEach(record => {
        const type = (record[typeCol] || 'other').toLowerCase().trim();
        if (!contentTypes[type]) {
          contentTypes[type] = [];
        }
        
        const performanceScore = numericColumns.reduce((sum, col) => {
          const value = parseFloat(record[col]) || 0;
          return sum + value;
        }, 0);
        
        contentTypes[type].push({
          ...record,
          performanceScore: parseFloat(performanceScore.toFixed(2))
        });
      });
    }
  }
  
  // Get top 5 for each content type and normalize to reel, carousel, video
  const result = {
    reel: [],
    carousel: [],
    video: []
  };
  
  // Process each content type group
  Object.entries(contentTypes).forEach(([type, items]) => {
    const normalizedType = type.toLowerCase();
    
    // Sort by performance score and take top 5
    const top5 = items
      .sort((a, b) => (b.performanceScore || 0) - (a.performanceScore || 0))
      .slice(0, 5)
      .map((item, index) => ({
        rank: index + 1,
        ...item
      }));
    
    // Map to our standard types
    if (normalizedType.includes('reel') || normalizedType === 'reel') {
      result.reel = top5;
    } else if (normalizedType.includes('carousel') || normalizedType === 'carousel') {
      result.carousel = top5;
    } else if (normalizedType.includes('video') || normalizedType === 'video') {
      result.video = top5;
    } else {
      // If type doesn't match, try to distribute across types
      // or add to all if it's a catch-all type
      if (normalizedType === 'all' || normalizedType === 'other') {
        // Distribute evenly or add to video as default
        if (result.video.length === 0) {
          result.video = top5;
        }
      }
    }
  });
  
  // If we have records but no content type column, show top 5 overall
  if (result.reel.length === 0 && result.carousel.length === 0 && result.video.length === 0) {
    const allRecords = records.map(record => {
      const performanceScore = numericColumns.reduce((sum, col) => {
        const value = parseFloat(record[col]) || 0;
        return sum + value;
      }, 0);
      return {
        ...record,
        performanceScore: parseFloat(performanceScore.toFixed(2))
      };
    });
    
    const top5 = allRecords
      .sort((a, b) => (b.performanceScore || 0) - (a.performanceScore || 0))
      .slice(0, 5)
      .map((item, index) => ({
        rank: index + 1,
        ...item
      }));
    
    // Default to video if no type detected
    result.video = top5;
  }
  
  return result;
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'CSV Processing API is running' });
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

