# CSV Campaign Analyzer

A web application with Express backend and React frontend for analyzing CSV campaign data.

## Features

- Upload CSV files from the frontend
- AI-powered campaign summary generation using Claude API including:
  - **Executive Summary**: High-level overview with hero stats and bottom-line assessment
  - **Goal vs. Actual Performance**: Direct comparison of KPIs against results
  - **ROI & Financial Impact**: Total spend, revenue, ROI, CAC, and ROAS analysis
  - **Top Performing Creative & Channels**: Insights into best-performing platforms and assets
  - **Key Learnings & Next Steps**: Post-mortem analysis with actionable recommendations

## Setup

### Backend

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Set up your Anthropic API key:
   - Get your API key from [Anthropic Console](https://console.anthropic.com/)
   - Create a `.env` file in the backend directory:
   ```bash
   cp .env.example .env
   # Then edit .env and add your API key
   ```
   - Or export it in your terminal:
   ```bash
   export ANTHROPIC_API_KEY=your_api_key_here
   ```

4. Start the server:
```bash
npm start
```

The backend will run on `http://localhost:3001`

### Frontend

1. Navigate to the frontend directory:
```bash
cd csvfrontend
```

2. Install dependencies (if not already installed):
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:5173` (or another port if 5173 is busy)

## Usage

1. Make sure both backend and frontend servers are running
2. Open the frontend URL in your browser
3. Click "Choose CSV File" and select a CSV file
4. Click "Analyze Campaign" to process the file
5. View the campaign summary with metrics and insights

## API Endpoint

### POST `/api/upload-csv`

Uploads a CSV file and returns a campaign summary.

**Request:**
- Method: POST
- Content-Type: multipart/form-data
- Body: Form data with `csvFile` field containing the CSV file

**Response:**
```json
{
  "success": true,
  "summary": {
    "executiveSummary": {
      "bottomLine": "Campaign succeeded with strong ROI",
      "heroStats": ["Stat 1", "Stat 2", "Stat 3"],
      "overallAssessment": "Overall campaign performance summary"
    },
    "goalVsActual": {
      "comparison": [...],
      "summary": "Goal performance summary"
    },
    "roiAndFinancial": {
      "totalSpend": "$10,000",
      "totalRevenue": "$25,000",
      "roi": "150%",
      "cac": "$50",
      "roas": "2.5x"
    },
    "topPerformers": {
      "channels": [...],
      "creatives": [...]
    },
    "keyLearnings": {
      "whatWorked": [...],
      "whatFailed": [...],
      "nextSteps": [...],
      "recommendations": "Strategic recommendations"
    }
  },
  "totalRecords": 100
}
```

## Technologies Used

- **Backend:** Express.js, Multer (file uploads), csv-parse (CSV parsing), Anthropic Claude API
- **Frontend:** React, Vite

## Environment Variables

- `ANTHROPIC_API_KEY`: Your Anthropic API key (required for campaign analysis)
- `PORT`: Server port (default: 3001)

