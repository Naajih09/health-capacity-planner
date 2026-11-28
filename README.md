# Health Capacity Strain and Recovery Planner

Team 222, 10Alytics Global Hackathon 2026 (Health Track). All data are synthetic.

## Stack
React, TypeScript, Vite, Tailwind CSS, Recharts. Pipeline in TypeScript on Node.js.

## Run
    npm install
    npm run pipeline     # validates the five CSVs and writes public/data/data.json
    npm test             # unit tests for statistics and capacity arithmetic
    npm run dev          # local app
    npm run build        # production build in dist/

## Data
Place the five CSVs and DATA_DICTIONARY.md in data/. The loader accepts fact_health_performance.csv or health_performance.csv.

## Sources
CHALLENGE_BRIEF.docx and DATA_DICTIONARY.md in the shared Drive folder. README.md from the dictionary's sources was not provided.
