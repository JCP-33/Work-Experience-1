require("dotenv").config();
const path = require("path");
const express = require("express");
const { sendToSupport } = require("./support");
const crypto = require("crypto");

const timingKey = process.env.SECRET_KEY;

if (!timingKey) {
  throw new Error("SECRET_KEY must be set in the environment");
}

function signTimestamp(timestamp) {
  const signature = crypto
    .createHmac("sha256", timingKey)
    .update(String(timestamp))
    .digest("hex");

  return `${timestamp}.${signature}`;
}

function verifyTimestampToken(token) {
  if (typeof token !== "string") return null;

  const [timestampText, receivedSignature] = token.split(".");
  const timestamp = Number(timestampText);

  if (!Number.isSafeInteger(timestamp) || !receivedSignature) return null;

  const expectedSignature = crypto
    .createHmac("sha256", timingKey)
    .update(timestampText)
    .digest("hex");

  const received = Buffer.from(receivedSignature, "hex");
  const expected = Buffer.from(expectedSignature, "hex");

  if (
    received.length !== expected.length ||
    !crypto.timingSafeEqual(received, expected)
  ) {
    return null;
  }

  return timestamp;
}

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(
  express.static(path.join(__dirname, "..", "public"), {
    extensions: ["html"],
  }),
);

app.get("/timing-token", (req, res) => {
  res.json({ timingToken: signTimestamp(Date.now()) });
});

app.post("/contact", (req, res) => {
  const submittedAt = verifyTimestampToken(req.body.timingToken);
  const tooFast = submittedAt === null || Date.now() - submittedAt < 3000;

  const honeypot = (req.body.honey || "").trim();

  if (honeypot !== "" || tooFast) {
    return res
      .status(200)
      .json({ ok: true, message: "Form submitted successfully" });
  }

  const name = (req.body.name || "").trim();
  const email = (req.body.email || "").trim();
  const message = (req.body.message || "").trim();

  if (!name || !email || !message) {
    return res.status(400).json({
      ok: false,
      error: "Please fill in your name, email and message.",
    });
  }

  sendToSupport({ name, email, message });
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Calico Media site running at http://localhost:${PORT}`);
});
