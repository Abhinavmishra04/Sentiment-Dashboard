import streamlit as st
import pandas as pd
from transformers import pipeline
import matplotlib.pyplot as plt

# ---------------------------------------------
# Page Config
# ---------------------------------------------
st.set_page_config(
    page_title="Sentiment Analysis Dashboard",
    layout="wide",
    initial_sidebar_state="collapsed"
)

st.markdown(
    """
    <style>
    :root {
        color-scheme: dark;
        --ink: #f3f4f6;
        --muted: #9ca3af;
        --midnight: #07090d;
        --panel: #0e1118;
        --line: #252b36;
        --cobalt: #2857ff;
        --lime: #d7ff00;
        --font-ui: "Segoe UI", Tahoma, sans-serif;
        --font-display: "Trebuchet MS", "Segoe UI", sans-serif;
        --font-data: Consolas, "Courier New", monospace;
    }

    html, body, [data-testid="stAppViewContainer"], .stApp {
        min-height: 100%;
        height: auto;
        overflow-y: auto !important;
        background: var(--midnight);
        color: var(--ink);
        font-family: var(--font-ui);
    }

    .stApp {
        background: var(--midnight);
    }

    [data-testid="stHeader"] {
        background: var(--midnight);
    }

    [data-testid="stMainBlockContainer"] {
        max-width: 1440px;
        padding: 2.4rem clamp(1.2rem, 4vw, 4rem) 5rem;
    }

    .dashboard-hero {
        position: relative;
        overflow: hidden;
        margin: 0 0 2rem;
        padding: clamp(1.7rem, 4vw, 3.5rem);
        border: 1px solid var(--line);
        border-left: 5px solid var(--cobalt);
        border-radius: 8px;
        background: #0b0e14;
    }

    .hero-kicker, .hero-tags {
        color: var(--lime);
        font-family: var(--font-data);
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
    }

    .dashboard-hero h1 {
        max-width: 850px;
        margin: 1.15rem 0 0.8rem;
        color: var(--lime);
        font-family: var(--font-display);
        font-size: clamp(2.5rem, 6vw, 5.2rem);
        font-weight: 800;
        letter-spacing: -0.045em;
        line-height: 1;
    }

    .dashboard-hero h1 span {
        color: var(--cobalt);
    }

    .dashboard-hero p {
        max-width: 650px;
        margin: 1.2rem 0 1.7rem;
        color: #b6bdc9;
        font-size: clamp(1rem, 1.6vw, 1.2rem);
        line-height: 1.65;
    }

    .hero-tags {
        display: flex;
        flex-wrap: wrap;
        gap: 0.45rem 1.2rem;
    }

    .hero-tags span {
        padding: 0.25rem 0;
        border-bottom: 1px solid var(--cobalt);
        font-size: 0.65rem;
    }

    h2, h3 {
        color: var(--lime) !important;
        font-family: var(--font-display);
        font-weight: 700 !important;
        letter-spacing: -0.025em;
    }

    [data-testid="stWidgetLabel"] p,
    [data-testid="stWidgetLabel"] label,
    [data-testid="stMetricLabel"],
    .stMarkdown strong {
        color: var(--lime);
    }

    [data-testid="stVerticalBlockBorderWrapper"] {
        border-color: var(--line) !important;
        border-radius: 8px !important;
        background: var(--panel);
        box-shadow: none;
    }

    [data-testid="stTextArea"] textarea,
    [data-testid="stSelectbox"] [data-baseweb="select"],
    [data-testid="stFileUploader"] section {
        border-color: var(--line);
        border-radius: 6px;
        background: #090c12;
        font-family: var(--font-ui);
    }

    [data-testid="stTextArea"] textarea {
        min-height: 140px;
    }

    .hero-kicker,
    .hero-tags {
        font-family: var(--font-data);
    }

    input[type="range"] {
        accent-color: var(--lime);
    }

    .stButton > button {
        min-height: 2.9rem;
        border: 1px solid var(--cobalt);
        border-radius: 6px;
        background: var(--cobalt);
        color: #fff;
        font-family: var(--font-ui);
        font-weight: 700;
        transition: background 160ms ease, color 160ms ease;
    }

    .stButton > button:hover {
        border-color: var(--lime);
        background: var(--lime);
        color: var(--midnight);
    }

    [data-testid="stMetric"] {
        padding: 1rem 1.1rem;
        border: 1px solid var(--line);
        border-radius: 6px;
        background: #090c12;
    }

    [data-testid="stMetricValue"] {
        color: var(--lime);
        font-family: var(--font-data);
        font-weight: 700;
    }

    [data-testid="stDataFrame"], [data-testid="stTable"] {
        border: 1px solid var(--line);
        border-radius: 6px;
        overflow: hidden;
    }

    [data-testid="stDataFrame"] *,
    [data-testid="stTable"] * {
        font-family: var(--font-data);
    }

    @media (max-width: 640px) {
        [data-testid="stMainBlockContainer"] {
            padding: 1.3rem 1rem 3rem;
        }

        .dashboard-hero {
            border-radius: 6px;
        }
    }
    </style>
    <section class="dashboard-hero">
        <div class="hero-kicker">Sentiment analysis / NLP dashboard</div>
        <h1>Understand<br><span>what people think.</span></h1>
        <p>Turn unstructured feedback into clear sentiment signals. Analyze a message, explore sample reviews, or bring your own CSV.</p>
        <div class="hero-tags">
            <span>Transformer powered</span>
            <span>Live analysis</span>
            <span>Batch insights</span>
        </div>
    </section>
    """,
    unsafe_allow_html=True,
)

# ---------------------------------------------
# Load Model (cached)
# ---------------------------------------------
@st.cache_resource
def load_model():
    try:
        return pipeline("sentiment-analysis")
    except Exception as exc:
        st.warning(
            "The sentiment model could not be loaded. This usually happens when the Hugging Face model is unavailable or the network connection is blocked."
        )
        st.code(str(exc))
        return None

classifier = load_model()


def safe_classify(texts, batch_size=1):
    if classifier is None:
        raise RuntimeError("Sentiment model is unavailable.")
    return classifier(texts, batch_size=batch_size)

# ---------------------------------------------
# Text Truncation
# ---------------------------------------------
MAX_WORDS = 400
def truncate_text(text):
    words = str(text).split()
    if len(words) > MAX_WORDS:
        return " ".join(words[:MAX_WORDS])
    return text

# =============================================
# 🔹 SECTION 1: LIVE TEXT ANALYSIS
# =============================================
with st.container(border=True):
    st.subheader("01  ·  Analyze a message")
    st.caption("Get a sentiment prediction and confidence score for one review.")

    user_text = st.text_area(
        "Your review",
        height=140,
        placeholder="For example: The quality is excellent and delivery was quick."
    )

    if st.button("Analyze sentiment", type="primary"):
        if not user_text.strip():
            st.warning("Please enter text")
        elif classifier is None:
            st.error("The model is unavailable. Please check your internet connection and try again.")
        else:
            try:
                result = safe_classify(truncate_text(user_text))[0]
                col1, col2 = st.columns(2)
                col1.metric("Prediction", result["label"])
                col2.metric("Confidence", f"{result['score']:.1%}")
            except Exception as exc:
                st.error(f"Unable to analyze the text: {exc}")

# =============================================
# 🔹 SECTION 2: DEMO DATA
# =============================================
st.markdown("### 02  ·  Choose your data")
demo_col, upload_col = st.columns([0.85, 1.15], gap="large")

with demo_col:
    with st.container(border=True):
        st.subheader("Try sample reviews")
        st.caption("Load a small set of positive and negative examples to explore the dashboard.")
        if st.button("Load demo reviews"):
            demo_data = {
                "review": [
                    "This movie was absolutely fantastic!",
                    "Amazing performance by the lead actor.",
                    "I loved every moment of this film, brilliant storyline.",
                    "Exceeded my expectations, highly recommended!",
                    "A masterpiece! Cinematography and acting were top notch.",
                    "Pretty good, but could have been better.",
                    "A delightful experience, I laughed and cried.",
                    "Great value for money, satisfied with the purchase.",
                    "Outstanding performance, I will watch it again.",
                    "The product works as expected, nothing extraordinary.",
                    "I am really happy with this purchase.",
                    "Best experience ever, highly satisfied!",
                    "Excellent quality, very pleased.",
                    "Totally loved it, amazing!",
                    "Worst experience ever, totally disappointed.",
                    "I would not recommend this to anyone.",
                    "Absolutely horrible! I regret buying this.",
                    "Not worth the hype, very disappointing.",
                    "The story was boring and too predictable.",
                    "Horrible taste and texture, won't buy again."
                ]
            }
            st.session_state["data"] = pd.DataFrame(demo_data)
            st.success("Demo reviews loaded.")

# =============================================
# 🔹 SECTION 3: CSV UPLOAD
# =============================================
with upload_col:
    with st.container(border=True):
        st.subheader("Upload your CSV")
        st.caption("Choose a CSV with a column containing reviews or other text feedback.")
        uploaded_file = st.file_uploader(
            "Drop a CSV file here",
            type=["csv"],
            label_visibility="collapsed",
        )

        if uploaded_file:
            st.session_state.pop("data", None)
            try:
                uploaded_data = pd.read_csv(uploaded_file)
            except (pd.errors.EmptyDataError, pd.errors.ParserError, UnicodeDecodeError) as exc:
                st.error(f"Unable to read the CSV file: {exc}")
            else:
                if uploaded_data.empty or len(uploaded_data.columns) == 0:
                    st.error("The uploaded CSV file has no data to analyze.")
                else:
                    st.session_state["data"] = uploaded_data

# =============================================
# 🔹 SECTION 4: COLUMN SELECTION
# =============================================
if "data" in st.session_state:
    df = st.session_state["data"]

    st.markdown("### 03  ·  Configure your analysis")
    with st.container(border=True):
        st.subheader("Select the text to analyze")
        text_column = st.selectbox(
            "Text column",
            df.columns
        )

        df = df[[text_column]].dropna()
        df[text_column] = df[text_column].astype(str).apply(truncate_text)
        df = df[df[text_column].str.strip().ne("")]

        if df.empty:
            st.error("The selected column contains no non-empty text to analyze.")
            st.stop()

        rows = st.slider(
            "Rows to analyze",
            min_value=1,
            max_value=len(df),
            value=min(1000, len(df))
        )

    df = df.head(rows)

    # =============================================
    # 🔹 SECTION 5: SENTIMENT ANALYSIS
    # =============================================
    if classifier is None:
        st.error("The model is unavailable. Please check your internet connection and try again.")
        st.stop()
    else:
        with st.spinner("Analyzing sentiments..."):
            try:
                results = safe_classify(list(df[text_column]), batch_size=16)
                df["prediction"] = [r["label"] for r in results]
                df["score"] = [r["score"] for r in results]
                st.success("Sentiment analysis completed!")
            except Exception as exc:
                st.error(f"Unable to analyze the dataset: {exc}")
                st.stop()

    # =============================================
    # 🔹 SECTION 6: DATA PREVIEW
    # =============================================
    st.subheader("📄 Data Preview")
    st.dataframe(df.head(10))

    # =============================================
    # 🔹 SECTION 7: VISUALIZATIONS (3+2 Layout)
    # =============================================
    st.subheader("📊 Sentiment Insights")

    # -------- First Row (3 plots) --------
    with st.container():
        col1, col2, col3 = st.columns(3)

        # 1️⃣ Bar Chart
        with col1:
            st.write("### Sentiment Count")
            st.bar_chart(df["prediction"].value_counts())

        # 2️⃣ Pie Chart
        with col2:
            st.write("### Sentiment Distribution")
            fig1, ax1 = plt.subplots()
            df["prediction"].value_counts().plot(
                kind="pie",
                autopct="%1.1f%%",
                ax=ax1
            )
            ax1.set_ylabel("")
            st.pyplot(fig1)

        # 3️⃣ Histogram
        with col3:
            st.write("### Confidence Score Histogram")
            fig2, ax2 = plt.subplots()
            ax2.hist(df["score"], bins=20)
            ax2.set_xlabel("Confidence")
            ax2.set_ylabel("Frequency")
            st.pyplot(fig2)

    # -------- Second Row (2 plots centered) --------
    with st.container():
        col4, col5, col6 = st.columns([1,1,1])

        # 4️⃣ Box Plot
        with col4:
            st.write("### Score by Sentiment")
            fig3, ax3 = plt.subplots()
            df.boxplot(column="score", by="prediction", ax=ax3)
            plt.suptitle("")
            st.pyplot(fig3)

        # 5️⃣ Trend View
        with col5:
            st.write("### Sentiment Trend")
            trend_df = df["prediction"].map({"POSITIVE": 1, "NEGATIVE": 0})
            st.line_chart(trend_df)

    # =============================================
    # 🔹 SECTION 8: FILTER REVIEWS
    # =============================================
    st.subheader("🔍 Filter Reviews")
    sentiment_filter = st.selectbox(
        "Select sentiment",
        ["ALL", "POSITIVE", "NEGATIVE"]
    )

    if sentiment_filter == "ALL":
        st.dataframe(df)
    else:
        st.dataframe(df[df["prediction"] == sentiment_filter])
