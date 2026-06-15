function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function randomWait(minMs, maxMs) {
  const duration = randomInt(minMs, maxMs);
  await wait(duration);
  return duration;
}

module.exports = {
  wait,
  randomInt,
  randomWait
};
