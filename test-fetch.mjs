async function test() {
  console.log("Fetching API...");
  try {
    const res = await fetch('http://localhost:3000/api/generate-quiz', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'prompt', topic: 'Sejarah', questionCount: 2, difficulty: 'mudah' })
    });
    console.log("Status:", res.status);
    const data = await res.json();
    console.log("Data:", data);
  } catch (err) {
    console.error("Error:", err);
  }
}
test();
