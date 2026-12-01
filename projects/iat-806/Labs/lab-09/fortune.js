// fortune.js
// Ask a question. The webcam sees things. The model gives a prophecy and a lucky color.
// The lucky color becomes the background of the page.

const video = document.querySelector("#video");

// Turn on the webcam. If the person says no, the app still works without it.
navigator.mediaDevices
  .getUserMedia({ video: true })
  .then((stream) => {
    video.srcObject = stream;
  })
  .catch(() => {
    video.style.display = "none";
  });

// ml5 model that says what is in a picture
// (in this version of ml5 it hands back a promise, so we wait for it below)
const classifierPromise = Promise.resolve(ml5.imageClassifier("MobileNet"));

document.querySelector("#send").addEventListener("click", async () => {
  const question = document.querySelector("#question").value;
  const output = document.querySelector("#output");

  output.textContent = "The spirits are looking...";

  try {
    // 1. Ask ml5 what the webcam sees. Keep the top 3 guesses.
    let seen = "nothing clear";
    let problem = "";
    try {
      if (video.readyState < 2) throw new Error("the camera is not on");
      const classifier = await classifierPromise; // wait until the model is loaded
      const results = await new Promise((resolve, reject) => {
        // ml5 gives back (results) or (error, results) depending on version, so check both
        classifier.classify(video, (a, b) => {
          if (Array.isArray(a)) resolve(a);
          else if (Array.isArray(b)) resolve(b);
          else reject(a || b || new Error("no answer from ml5"));
        });
      });
      seen = results
        .slice(0, 3)
        .map((r) => r.label.split(",")[0]) // "coffee mug, cup" -> "coffee mug"
        .join(", ");
    } catch (e) {
      // keep going without the webcam, but show why
      problem = "\n(Webcam problem: " + (e.message || e) + ")";
    }

    // 2. Put the question and what ml5 saw into the prompt.
    const prompt = `
    You are a mysterious fortune teller.
    Someone asks you this question:
    ${question}
    Your crystal ball shows these things around them:
    ${seen}
    Answer in exactly two lines.
    Line 1: a short, strange prophecy in two sentences. Mention one of the things you see.
    Line 2: only one CSS color name that is their lucky color, like tomato or skyblue. Nothing else on this line.
    `;

    output.textContent = "The spirits are thinking...";
    const answer = await chat(prompt);

    // 3. Split the answer into lines. The last line should be the color.
    const lines = answer
      .trim()
      .split("\n")
      .filter((line) => line.trim() !== "");
    const color = lines[lines.length - 1].trim().toLowerCase();
    const prophecy = lines.slice(0, -1).join(" ");

    output.textContent =
      "I see: " +
      seen +
      problem +
      "\n\n" +
      prophecy +
      "\n\nLucky color: " +
      color;

    // 4. Check the color before using it.
    if (CSS.supports("color", color)) {
      document.body.style.background = color;
    } else {
      output.textContent +=
        "\n(That's not a real color, so the background stays.)";
    }
  } catch (error) {
    // For example: wrong or missing key
    output.textContent = "Something went wrong: " + error.message;
  }
});
