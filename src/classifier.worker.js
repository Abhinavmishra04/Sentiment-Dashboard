import { pipeline } from "@huggingface/transformers";

let classifier;

self.onmessage = async ({ data }) => {
  const { id, texts } = data;
  try {
    if (!classifier) {
      classifier = await pipeline(
        "sentiment-analysis",
        "Xenova/distilbert-base-uncased-finetuned-sst-2-english",
        {
          dtype: "q4",
          progress_callback: (progress) => self.postMessage({ id, progress }),
        },
      );
    }
    const output = await classifier(texts, { batch_size: 16 });
    self.postMessage({ id, output });
  } catch (error) {
    self.postMessage({ id, error: error?.message || "The model could not be loaded." });
  }
};
