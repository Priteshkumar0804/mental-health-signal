# Mental Health Signal: Student Wellness Analytics
 
An end-to-end Machine Learning web application that predicts a student's **mental health score** from their social media usage, academic habits, lifestyle and stress level.
 
A model trained with Scikit-learn is served through a **FastAPI** backend and used by a responsive **HTML, CSS and JavaScript** frontend.
 
> **Disclaimer:** This project is for educational and informational purposes only. It is not a medical or psychological diagnostic tool, and it is not a substitute for professional assessment. If you are struggling, please talk to someone you trust or a qualified professional.
 
<p align="center">
  <img src="docs/screenshots/form.png" width="48%" alt="Assessment form">
  <img src="docs/screenshots/result.png" width="48%" alt="Prediction result">
</p>
<p align="center"><em>Assessment form (left) and predicted score (right)</em></p>
---
 
## Table of Contents
 
- [Features](#features)
- [How It Works](#how-it-works)
- [Tech Stack](#tech-stack)
- [Machine Learning Workflow](#machine-learning-workflow)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [API Reference](#api-reference)
- [Troubleshooting](#troubleshooting)
- [Future Improvements](#future-improvements)
- [Author](#author)
---
 
## Features
 
- Student wellness assessment form with 12 validated inputs
- Social media, academic and lifestyle indicators
- Machine Learning-based score prediction
- FastAPI backend that loads the trained model
- Responsive interface with loading, result and error states
- Animated gauge that shows the predicted score exactly as returned by the model
## How It Works
 
```text
┌────────────┐   JSON (12 inputs)   ┌──────────────┐   features   ┌──────────────┐
│  Frontend  │ ───────────────────▶ │   FastAPI    │ ───────────▶ │ ML model     │
│ (browser)  │ ◀─────────────────── │  /predict    │ ◀─────────── │ (.pkl file)  │
└────────────┘   predicted score    └──────────────┘   score      └──────────────┘
```
 
1. The user fills in the assessment form.
2. The frontend validates the inputs and sends them to `POST /predict`.
3. The backend runs the trained model on the data.
4. The predicted score is returned and shown in the result panel.
## Tech Stack
 
| Category | Technologies |
|---|---|
| Language | Python |
| Data analysis | Pandas, NumPy |
| Visualization | Matplotlib, Seaborn |
| Machine Learning | Scikit-learn |
| Backend | FastAPI, Pydantic, Uvicorn |
| Frontend | HTML, CSS, JavaScript (no frameworks) |
| Model storage | Joblib |
| Tools | Jupyter Notebook, VS Code, Git, GitHub |
 
## Machine Learning Workflow
 
1. Data collection
2. Data cleaning and preprocessing
3. Exploratory data analysis (EDA)
4. Feature engineering
5. Model training
6. Model evaluation
7. Model serialization with Joblib
8. Model integration with FastAPI
9. Frontend and backend integration
The full analysis and training code is in [`ML_Project.ipynb`](ML_Project.ipynb).
 
<!-- TODO: add your evaluation results once you have them, for example:
| Metric | Value |
|---|---|
| R² score | ... |
| MAE | ... |
-->
 
## Project Structure
 
```text
mental-health-signal/
│
├── main.py                                         # FastAPI backend
├── Mental_Health_Model.pkl                         # Trained model
├── ML_Project.ipynb                                # EDA, training, evaluation
├── requirements.txt                                # Python dependencies
├── Student Social Media And Mental Health Impact.csv   # Dataset
├── index.html                                      # Frontend structure
├── style.css                                       # Frontend styling
├── script.js                                       # Validation and API calls
├── .gitignore
└── README.md
```
 
## Getting Started
 
### Prerequisites
 
- Python 3.9 or newer
- Git
- VS Code with the **Live Server** extension (optional)
### 1. Clone the repository
 
```bash
git clone https://github.com/Priteshkumar0804/mental-health-signal.git
cd mental-health-signal
```
 
### 2. Create and activate a virtual environment
 
```bash
python -m venv venv
```
 
Windows (PowerShell):
 
```powershell
.\venv\Scripts\Activate.ps1
```
 
macOS / Linux:
 
```bash
source venv/bin/activate
```
 
### 3. Install dependencies
 
```bash
pip install -r requirements.txt
```
 
> The saved model should be loaded with the same scikit-learn version it was trained with. Keep the version pinned in `requirements.txt` (check yours with `pip freeze`).
 
### 4. Start the backend
 
```bash
python -m uvicorn main:app --reload
```
 
| | URL |
|---|---|
| API | http://127.0.0.1:8000 |
| Interactive docs | http://127.0.0.1:8000/docs |
 
The frontend runs from a different address than the API, so `main.py` must allow cross-origin requests (CORS):
 
```python
from fastapi.middleware.cors import CORSMiddleware
 
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # fine for local development; restrict this in production
    allow_methods=["*"],
    allow_headers=["*"],
)
```
 
### 5. Run the frontend
 
**Option A: VS Code Live Server**
Open the project folder in VS Code, right-click `index.html` and choose **Open with Live Server**.
 
**Option B: Python's built-in server** (open a second terminal)
 
```bash
python -m http.server 5500
```
 
Then visit http://127.0.0.1:5500
 
Keep the backend running while you submit an assessment.
 
## API Reference
 
### `POST /predict`
 
**Request body**
 
| Field | Type | Allowed values |
|---|---|---|
| `age` | integer | 10–100 |
| `gender` | string | `Male`, `Female` |
| `country` | string | Country name |
| `academic_level` | string | `High School`, `Undergraduate`, `Graduate` |
| `most_used_platform` | string | `Facebook`, `Instagram`, `Snapchat`, `Twitter`, `YouTube`, `TikTok`, `LinkedIn`, `LINE`, `KakaoTalk`, `VKontakte`, `WhatsApp`, `WeChat` |
| `purpose_of_use` | string | `Networking`, `Education`, `Entertainment`, `News` |
| `avg_daily_usage_hours` | number | 0–24 |
| `daily_unlocks` | integer | 0 or more |
| `study_hours` | number | 0–24 |
| `physical_activity_hours` | number | 0–24 |
| `sleep_hours_per_night` | number | 0–24 |
| `stress_level` | string | `Low`, `Medium`, `High`, `Very High` |
 
**Example request**
 
```json
{
  "age": 22,
  "gender": "Male",
  "country": "India",
  "academic_level": "Undergraduate",
  "most_used_platform": "Instagram",
  "purpose_of_use": "Entertainment",
  "avg_daily_usage_hours": 5.5,
  "daily_unlocks": 60,
  "study_hours": 4,
  "physical_activity_hours": 1,
  "sleep_hours_per_night": 7,
  "stress_level": "Medium"
}
```
 
**Example response**
 
```json
{
  "predicted_mental_health_score": 6.78
}
```
 
**Status codes**
 
| Code | Meaning |
|---|---|
| 200 | Prediction returned |
| 422 | Invalid or missing input |
| 500 | Internal server error |
 
## Troubleshooting
 
| Problem | Likely cause and fix |
|---|---|
| "Could not reach the backend" in the app | The backend is not running, or CORS is missing in `main.py`. |
| `uvicorn` is not recognized | Activate the virtual environment, then run `pip install -r requirements.txt`. |
| "Could not import module main" | Run the command from the folder that contains `main.py`. |
| 422 error after submitting | A field value does not match what the model expects. Check the allowed values above. |
| Model fails to load | Your scikit-learn version differs from the one used for training. |
| Page looks unstyled | `style.css` is missing or is not in the same folder as `index.html`. |
 
## Future Improvements
 
- Deploy the application online
- Improve model performance through more experiments
- Add more detailed wellness analytics
- Add explanations for individual predictions
- Improve accessibility and the overall user experience
## Dataset
 
<!-- TODO: add the dataset source and license, for example the Kaggle page it came from -->
The model was trained on `Student Social Media And Mental Health Impact.csv`.
 
## Author
 
**Pritesh Kumar**
GitHub: [@Priteshkumar0804](https://github.com/Priteshkumar0804)
 
---
 
If you find this project useful, feel free to explore the repository, star it, and share your feedback.
 