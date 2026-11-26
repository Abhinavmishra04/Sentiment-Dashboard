# Sentiment Analysis Dashboard — Project Report

**Report date:** 11 November 2026  
**Project type:** Interactive sentiment-analysis web application  
**Primary framework:** Streamlit

## 1. Executive summary

The Sentiment Analysis Dashboard is a Python application for assigning positive or negative sentiment labels to short text reviews. It combines a pretrained Hugging Face Transformer model with a Streamlit interface. Users can analyze one message, load built-in example reviews, or upload a CSV and select the column containing text. For batch analysis, the application presents prediction results, confidence scores, visual summaries, and a sentiment filter.

The model is pretrained; the project does not train a sentiment model as part of the dashboard workflow. This makes inference available without a project-specific training step, but the first run may need to download model files from Hugging Face.

## 2. Project objectives and user workflow

The application is intended to:

- Demonstrate a practical text-to-inference workflow.
- Make sentiment predictions accessible through a browser-based UI.
- Support both individual text and small-to-medium CSV batches.
- Present model outputs in tables and charts.

Typical user flow:

1. Open the dashboard.
2. Either enter a review, load the built-in demo reviews, or upload a CSV.
3. For batch data, select the column containing text and choose how many rows to analyze.
4. Review the predicted labels and confidence scores.
5. Explore the charts and filter the result table by sentiment.

## 3. Technology stack

| Component | Role |
|---|---|
| Python | Application and data-processing language |
| Streamlit | Interactive web interface and session state |
| Hugging Face Transformers | Loads and runs the sentiment-analysis pipeline |
| PyTorch | Model inference backend |
| Pandas | CSV reading, text preparation, and result tables |
| Matplotlib | Pie, histogram, and box-plot visualizations |
| scikit-learn | Listed as a project dependency; the Streamlit app does not directly import it |

The dependency list is maintained in both the root `requirements.txt` and `Frontend/requirements.txt`. Dependencies are not version-pinned in those files.

Versions observed in the development environment during analysis: Python 3.14.0, PyTorch 2.15.0+cpu, Transformers 5.22.2, Streamlit 1.67.0, Pandas 3.1.1, Matplotlib 3.11.2, and scikit-learn 1.9.1. These are environment observations, not declared compatibility guarantees.

## 4. Application architecture

The main application is `Frontend/main.py`. It runs as a Streamlit script:

1. **Configure page and interface.** Streamlit is set to wide layout. CSS provides the midnight-black, electric-cobalt, and acid-lime theme, with local system font stacks for headings, interface text, and data.
2. **Load the model.** `load_model()` is decorated with `st.cache_resource`, so the pipeline is reused rather than loaded anew on each normal rerun. If model initialization fails, the UI displays a warning and the exception details.
3. **Collect text or data.** Users can type a single review, load demo rows into `st.session_state`, or upload a CSV.
4. **Prepare batch text.** The app selects one column, drops missing and blank entries, converts values to strings, and truncates each entry to at most 400 whitespace-separated words. A slider controls the number of rows analyzed, up to 1,000 by default.
5. **Run inference.** Batch rows are passed to the Transformers classifier in batches of 16. Single messages are classified individually.
6. **Present results.** Predictions and confidence scores are added to the selected text data and shown in a preview table, charts, and a filterable table.

The CSV uploaded by a user is held in Streamlit session state for the current app session; the dashboard does not save uploaded files to the project’s data folders.

## 5. Model and prediction behavior

The app calls `pipeline("sentiment-analysis")` without an explicit model name. In the inspected runtime, Transformers resolved that task to `distilbert/distilbert-base-uncased-finetuned-sst-2-english`.

For each text, the pipeline returns:

- `label`: normally `POSITIVE` or `NEGATIVE` for the default model.
- `score`: the model’s confidence/probability-like score for the selected label, shown as a percentage for single-text results and as a numeric value in batch tables.

The score is a model output, not a calibrated measure of human certainty. The dashboard does not fine-tune the model or independently validate its predictions against ground truth.

## 6. Main features

### Single-message analysis

The user enters a review and clicks **Analyze sentiment**. Empty input is rejected with a warning. A successful response displays the label and confidence percentage. Inference errors are surfaced in the interface.

### Built-in demo reviews

The demo button loads 20 example reviews into the app session. These sample rows cover positive and negative wording and are then processed by the same batch pipeline and charts as uploaded data.

### CSV upload and batch analysis

The upload control accepts CSV files. The app attempts to parse the file and reports common CSV parsing, empty-file, and decoding errors. Empty datasets and selections with no non-empty text are rejected. The user chooses the text column and a row limit before inference.

Example CSV:

```csv
review
"The quality is excellent and delivery was quick."
"This was disappointing and did not work as expected."
```

### Results and visualizations

Batch results include:

- A preview of the first 10 analyzed rows.
- A sentiment-count bar chart.
- A sentiment-distribution pie chart.
- A confidence-score histogram.
- A confidence-score box plot grouped by predicted label.
- A trend-style line chart based on row order.
- A selector to show all rows or only positive/negative predictions.

The trend chart maps `POSITIVE` to 1 and `NEGATIVE` to 0. It is an index-by-row visualization, not a date/time trend unless the input has already been arranged meaningfully by time.

## 7. Data files and notebooks

| Path | Observed contents | Purpose |
|---|---|---|
| `Data/Raw/imdb_dataset.csv` | 50,000 rows; `review` and `sentiment` columns; approximately 66 MB | Raw review dataset |
| `Data/Clean/comments.csv` | 100 rows; `comment` and `sentiment` columns; approximately 126 KB | Small cleaned/demo dataset |
| `Notebook/Clean_Demo_Data_For_Sentimental_Dashboard_Project.ipynb` | Pandas cleaning steps | Selects review/sentiment columns, renames review to comment, strips HTML-like tags, normalizes newlines/whitespace, uppercases sentiment, and exports a CSV |
| `Notebook/sentiment_analysis.ipynb` | Transformer inference and a basic plot | Loads comments, runs the sentiment pipeline, adds prediction and score columns, and plots prediction counts |

The notebooks contain `/content/...` paths, which are typical of a hosted notebook environment. Those paths may need adjustment to run locally.

The Streamlit app does not automatically load either checked-in CSV; its current batch sources are the built-in demo data and the user's uploaded CSV.

## 8. Repository layout

```text
Sentiment-Dashboard/
├── Data/
│   ├── Clean/comments.csv
│   └── Raw/imdb_dataset.csv
├── Frontend/
│   ├── main.py
│   └── requirements.txt
├── Notebook/
│   ├── Clean_Demo_Data_For_Sentimental_Dashboard_Project.ipynb
│   └── sentiment_analysis.ipynb
├── requirements.txt
├── Readme.md
└── PROJECT_REPORT.md
```

## 9. Installation and running locally

Use Python with the dependencies installed. The README suggests Python 3.10 in a Conda environment; the development environment inspected for this report used Python 3.14.0.

From the repository root:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Set-Location Frontend
streamlit run main.py
```

Alternatively, activate a Conda environment and install the same requirements:

```powershell
conda create -n sentiment-dashboard python=3.10 -y
conda activate sentiment-dashboard
pip install -r requirements.txt
cd Frontend
streamlit run main.py
```

On the first model load, an internet connection may be needed to download the default model from Hugging Face. Subsequent runs can use the local Hugging Face cache. On Windows, Hugging Face may emit a symlink warning if Windows Developer Mode is disabled; caching still works, although it may use more disk space.

## 10. Error handling and validation

The current app includes user-facing handling for model initialization failure, single-text inference failure, batch inference failure, malformed/empty CSV files, and blank selected text. Batch-analysis failures stop further result rendering rather than attempting to chart absent predictions.

During development, the following checks were run:

- Python syntax compilation passed.
- A real inference call returned a valid label and score.
- Streamlit's app test exercised the demo button and CSV-upload analysis workflows without app exceptions.
- The running Streamlit server returned a healthy response at its health endpoint.
- The styling changes were viewed in the browser.

## 11. Constraints and considerations

- **Binary output:** The default task/model produces positive or negative sentiment; neutral sentiment is not a supported output in this app setup.
- **Not domain-specific:** A general review model may behave differently on specialized, sarcastic, mixed, or context-dependent text.
- **Confidence interpretation:** Scores should not be treated as calibrated certainty.
- **Runtime and memory:** Transformer inference can be slow on CPU, particularly for large uploads. The slider allows row limiting, but the app does not impose a separate application-level CSV row cap.
- **Rerun behavior:** Streamlit reruns the script when widget state changes. The model resource is cached, but batch inference itself is not cached, so changing controls can trigger another inference pass.
- **Dataset mismatch:** The checked-in cleaned CSV has 100 rows, while the app's built-in demo set has 20. Neither is automatically loaded by the current app.
- **No persistence/export workflow:** Results remain in the active app session; the current UI does not provide a dedicated analyzed-CSV download.
- **Dependency reproducibility:** Requirements are unpinned, so installs at different dates may resolve different library versions.

## 12. Potential next steps

1. Add an analyzed-results CSV download.
2. Cache batch results or run inference only after an explicit submit action to reduce repeated work on widget reruns.
3. Define and document supported Python/library versions; pin dependencies after compatibility testing.
4. Add a configurable model identifier, including an optional domain-specific or neutral-capable model.
5. Add progress feedback and a configurable maximum upload/row count for large files.
6. Update notebook paths to support both local execution and hosted notebooks.
7. Add automated tests for CSV validation, text cleanup, batch results, and chart inputs.

## 13. Reference links

- Application: [`Frontend/main.py`](./Frontend/main.py)
- User-facing overview and run instructions: [`Readme.md`](./Readme.md)
- Dependencies: [`requirements.txt`](./requirements.txt)
- Raw dataset: [`Data/Raw/imdb_dataset.csv`](./Data/Raw/imdb_dataset.csv)
- Cleaned dataset: [`Data/Clean/comments.csv`](./Data/Clean/comments.csv)
- Data-cleaning notebook: [`Notebook/Clean_Demo_Data_For_Sentimental_Dashboard_Project.ipynb`](./Notebook/Clean_Demo_Data_For_Sentimental_Dashboard_Project.ipynb)
- Inference notebook: [`Notebook/sentiment_analysis.ipynb`](./Notebook/sentiment_analysis.ipynb)
