"""
ClassTrack - Attendance Risk Model (TensorFlow / Keras -> TensorFlow Lite)

Predicts the probability that a student will finish the semester AT or ABOVE
their target attendance %, using only the numbers the app already has.

Outputs (all inside ./out):
  risk_model.tflite  - TensorFlow Lite model (for TFLite runtimes)
  riskModel.json     - same trained weights, used by the React Native app
                       to run the network fully on the phone (no server call)

Run:  pip install tensorflow numpy
      python train_risk_model.py
"""
import json, os
import numpy as np
import tensorflow as tf

PLANNED = 40          # assumed classes held in a whole semester
SEED = 7
rng = np.random.default_rng(SEED)
tf.keras.utils.set_random_seed(SEED)


def features(attended, total, target):
    """Feature vector shared by training and the app. All values ~0..1."""
    total = np.maximum(total, 1)
    cur = attended / total
    tgt = target / 100.0
    prog = np.minimum(total / PLANNED, 1.0)
    gap = cur - tgt
    remaining = np.maximum(PLANNED - total, 1)
    need = np.clip((tgt * PLANNED - attended) / remaining, 0.0, 1.5) / 1.5
    return np.stack([cur, tgt, prog, gap, need], axis=1).astype("float32")


def make_data(n):
    total = rng.integers(3, PLANNED, n)
    target = rng.choice([60, 65, 70, 75, 80, 85, 90], n)
    true_rate = np.clip(rng.beta(8, 2, n), 0.2, 1.0)          # student's habit
    attended = rng.binomial(total, true_rate)
    future_rate = np.clip(true_rate + rng.normal(0, 0.05, n), 0.0, 1.0)
    future = rng.binomial(PLANNED - total, future_rate)
    final_pct = (attended + future) / PLANNED * 100
    y = (final_pct >= target).astype("float32")                 # 1 = meets target
    return features(attended, total, target), y


X, y = make_data(300_000)
split = int(len(X) * 0.9)
Xtr, ytr, Xte, yte = X[:split], y[:split], X[split:], y[split:]

model = tf.keras.Sequential([
    tf.keras.layers.Input(shape=(5,)),
    tf.keras.layers.Dense(16, activation="relu"),
    tf.keras.layers.Dense(8, activation="relu"),
    tf.keras.layers.Dense(1, activation="sigmoid"),
])
model.compile(optimizer=tf.keras.optimizers.Adam(0.01), loss="binary_crossentropy", metrics=["accuracy"])
model.fit(Xtr, ytr, epochs=12, batch_size=512, validation_split=0.1, verbose=2)
loss, acc = model.evaluate(Xte, yte, verbose=0)
print(f"\nTest accuracy: {acc:.3f}  loss: {loss:.3f}")

os.makedirs("out", exist_ok=True)

# 1) TensorFlow Lite model
conv = tf.lite.TFLiteConverter.from_keras_model(model)
open("out/risk_model.tflite", "wb").write(conv.convert())

# 2) Weights for on-device inference inside the React Native app
layers = []
for l in model.layers:
    W, b = l.get_weights()
    act = l.get_config()["activation"]
    layers.append({"W": np.round(W, 6).tolist(), "b": np.round(b, 6).tolist(), "activation": act})
json.dump({"planned": PLANNED, "inputs": ["cur", "target", "progress", "gap", "need"], "layers": layers},
          open("out/riskModel.json", "w"))

# sample vectors so the JS implementation can be checked against Keras
samples = features(np.array([20, 10, 30, 5, 36]), np.array([30, 20, 35, 10, 38]), np.array([75, 75, 80, 75, 90]))
json.dump({"inputs": samples.tolist(), "outputs": model.predict(samples, verbose=0).ravel().tolist()},
          open("out/check_samples.json", "w"))
print("Saved: out/risk_model.tflite, out/riskModel.json")
