import { useState } from 'react'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import '../App.css'

function MarketingAnalytics() {
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [analytics, setAnalytics] = useState(null)
  const [charts, setCharts] = useState(null)
  const [contentTypes, setContentTypes] = useState(null)
  const [selectedContentType, setSelectedContentType] = useState('reel')
  const [error, setError] = useState(null)

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0]
    if (selectedFile) {
      setFile(selectedFile)
      setError(null)
      setAnalytics(null)
      setCharts(null)
      setContentTypes(null)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!file) {
      setError('Please select a CSV file')
      return
    }

    setLoading(true)
    setError(null)
    setAnalytics(null)
    setCharts(null)
    setContentTypes(null)

    const formData = new FormData()
    formData.append('csvFile', file)

    try {
      const response = await fetch('http://localhost:3001/api/upload-csv', {
        method: 'POST',
        body: formData
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to process CSV file')
      }

      setAnalytics(data.analytics)
      setCharts(data.charts)
      setContentTypes(data.contentTypes)
    } catch (err) {
      setError(err.message || 'An error occurred while processing the file')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="app">
      <div className="container">
        <h1>Marketing Analytics Dashboard</h1>
        <p className="subtitle">Upload a CSV file to get comprehensive marketing campaign insights</p>

        <form onSubmit={handleSubmit} className="upload-form">
          <div className="file-input-wrapper">
            <input
              type="file"
              id="csvFile"
              accept=".csv"
              onChange={handleFileChange}
              className="file-input"
            />
            <label htmlFor="csvFile" className="file-label">
              {file ? file.name : 'Choose CSV File'}
            </label>
          </div>

          <button 
            type="submit" 
            disabled={!file || loading}
            className="submit-button"
          >
            {loading ? 'Processing...' : 'Analyze Campaign'}
          </button>
        </form>

        {error && (
          <div className="error-message">
            <strong>Error:</strong> {error}
          </div>
        )}

        {analytics && (
          <div className="summary-container">
            <h2>Marketing Analytics Report</h2>
            
            {/* Did it work? */}
            {analytics.didItWork && (
              <div className="summary-section executive-summary">
                <h3>✅ Did it work?</h3>
                <div className="bottom-line">
                  <p className="bottom-line-text">{analytics.didItWork.verdict}</p>
                </div>
                
                {analytics.didItWork.keyMetrics && analytics.didItWork.keyMetrics.length > 0 && (
                  <div className="hero-stats">
                    <h4>Key Metrics</h4>
                    <div className="financial-grid">
                      {analytics.didItWork.keyMetrics.map((metric, index) => (
                        <div key={index} className="financial-item">
                          <span className="financial-label">{metric.metric}</span>
                          <span className="financial-value">{metric.value}</span>
                          <span className="financial-subtext">Avg: {metric.average}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* What drove results? */}
            {analytics.whatDroveResults && (
              <div className="summary-section">
                <h3>🚀 What drove results?</h3>
                
                {analytics.whatDroveResults.topChannels && analytics.whatDroveResults.topChannels.length > 0 && (
                  <div className="performers-subsection">
                    <h4>Top Performing Channels</h4>
                    <div className="top-performers">
                      {analytics.whatDroveResults.topChannels.map((channel, index) => (
                        <div key={index} className="performer-item">
                          <div className="performer-rank">#{index + 1}</div>
                          <div className="performer-details">
                            <div className="performer-name">{channel.channel}</div>
                            <div className="performer-performance">
                              Total Value: {channel.totalValue} | Records: {channel.records}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {analytics.whatDroveResults.insights && analytics.whatDroveResults.insights.length > 0 && (
                  <div className="learnings-subsection">
                    <h4 className="learnings-next">Key Insights</h4>
                    <ul className="learnings-list">
                      {analytics.whatDroveResults.insights.map((insight, index) => (
                        <li key={index}>{insight}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Visualizations */}
            {charts && (
              <div className="summary-section">
                <h3>📊 Data Visualizations</h3>
                
                {/* Chart 1 */}
                {charts.chart1 && charts.chart1.data && charts.chart1.data.length > 0 && (
                  <div className="chart-container">
                    <h4>{charts.chart1.title}</h4>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={charts.chart1.data}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey={charts.chart1.xAxis} 
                          tick={{ fill: '#888', fontSize: 12 }}
                        />
                        <YAxis 
                          tick={{ fill: '#888', fontSize: 12 }}
                        />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #646cff' }}
                        />
                        <Legend />
                        <Line 
                          type="monotone" 
                          dataKey={charts.chart1.yAxis} 
                          stroke="#646cff" 
                          strokeWidth={2}
                          dot={{ fill: '#646cff', r: 4 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}

                {/* Chart 2 */}
                {charts.chart2 && charts.chart2.data && charts.chart2.data.length > 0 && (
                  <div className="chart-container">
                    <h4>{charts.chart2.title}</h4>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={charts.chart2.data}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey={charts.chart2.xAxis} 
                          tick={{ fill: '#888', fontSize: 12 }}
                          angle={-45}
                          textAnchor="end"
                          height={80}
                        />
                        <YAxis 
                          tick={{ fill: '#888', fontSize: 12 }}
                        />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #646cff' }}
                        />
                        <Legend />
                        <Bar 
                          dataKey={charts.chart2.yAxis} 
                          fill="#646cff"
                          radius={[8, 8, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            )}

            {/* Content Type Selector and Top 5 */}
            {contentTypes && (
              <div className="summary-section">
                <h3>🏆 Top 5 Content by Type</h3>
                
                <div className="content-type-selector">
                  <label htmlFor="contentType" className="content-type-label">
                    Select Content Type:
                  </label>
                  <select
                    id="contentType"
                    value={selectedContentType}
                    onChange={(e) => setSelectedContentType(e.target.value)}
                    className="content-type-select"
                  >
                    <option value="reel">Reel</option>
                    <option value="carousel">Carousel</option>
                    <option value="video">Video</option>
                  </select>
                </div>

                {contentTypes[selectedContentType] && contentTypes[selectedContentType].length > 0 ? (
                  <div className="top-content-list">
                    {contentTypes[selectedContentType].map((item, index) => (
                      <div key={index} className="content-item">
                        <div className="content-rank">#{item.rank || index + 1}</div>
                        <div className="content-details">
                          <div className="content-header">
                            <span className="content-performance-score">
                              Performance Score: {item.performanceScore || 'N/A'}
                            </span>
                          </div>
                          <div className="content-data">
                            {Object.entries(item)
                              .filter(([key]) => key !== 'rank' && key !== 'performanceScore')
                              .map(([key, value]) => (
                                <div key={key} className="content-field">
                                  <span className="content-field-label">{key}:</span>
                                  <span className="content-field-value">{String(value)}</span>
                                </div>
                              ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="no-content-message">
                    <p>No {selectedContentType} content found in the data.</p>
                  </div>
                )}
              </div>
            )}

            {/* Basic Stats */}
            {analytics.basicStats && (
              <div className="summary-section basic-stats">
                <h3>📈 Data Overview</h3>
                <div className="summary-grid">
                  <div className="summary-item">
                    <span className="label">Total Records:</span>
                    <span className="value">{analytics.basicStats.totalRecords}</span>
                  </div>
                  {analytics.basicStats.dateRange && (
                    <>
                      <div className="summary-item">
                        <span className="label">Start Date:</span>
                        <span className="value">{analytics.basicStats.dateRange.start}</span>
                      </div>
                      <div className="summary-item">
                        <span className="label">End Date:</span>
                        <span className="value">{analytics.basicStats.dateRange.end}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default MarketingAnalytics

