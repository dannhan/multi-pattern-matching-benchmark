const fs = require('fs');
const { performance } = require('perf_hooks');

// =====================
// 1. DATA LOAD
// =====================
const cleanedData = JSON.parse(fs.readFileSync('./cleaned_articles.json', 'utf8'));

const MULTIPLIER = 5; 
const articles = [];
for (let i = 0; i < MULTIPLIER; i++) {
  for (const doc of cleanedData) {
    articles.push({
      id: doc.id + (i * 100000), // Mencegah ID duplikat
      title: doc.title,
      content: doc.content
    });
  }
}

const testScenarios = {
  "Skenario 1 (5 Kata Kunci)": ["mahasiswa", "parkir", "fakultas", "gedung", "foodcourt"],
  "Skenario 2 (20 Kata Kunci)": [
    "mahasiswa", "parkir", "fakultas", "gedung", "foodcourt", 
    "rektor", "dosen", "kuliah", "jadwal", "skripsi",
    "ujian", "nilai", "krs", "khs", "semester",
    "tugas", "praktikum", "laboratorium", "perpustakaan", "buku"
  ],
  "Skenario 3 (50 Kata Kunci)": [
    "mahasiswa", "parkir", "fakultas", "gedung", "foodcourt", 
    "rektor", "dosen", "kuliah", "jadwal", "skripsi",
    "ujian", "nilai", "krs", "khs", "semester",
    "tugas", "praktikum", "laboratorium", "perpustakaan", "buku",
    "jurnal", "penelitian", "organisasi", "bem", "hima",
    "ukm", "kegiatan", "rapat", "proposal", "dana",
    "beasiswa", "ukt", "pembayaran", "akademik", "kemahasiswaan",
    "lulus", "wisuda", "alumni", "kerja", "karir",
    "kampus", "pendidikan", "prestasi", "kompetisi", "inovasi",
    "teknologi", "sains", "sosial", "budaya", "nasional"
  ]
};

// =====================
// 2. ALGORITHMS
// =====================

// --- A. BRUTE FORCE ---
function bruteForceCount(text, pattern) {
  const n = text.length;
  const m = pattern.length;
  if (m === 0 || m > n) return 0;

  let count = 0;
  for (let i = 0; i <= n - m; i++) {
    let match = true;
    for (let j = 0; j < m; j++) {
      if (text[i + j] !== pattern[j]) {
        match = false;
        break;
      }
    }
    if (match) count++;
  }
  return count;
}

function runBruteForce(docs, keywords) {
  let totalMatches = 0;
  for (const doc of docs) {
    for (const keyword of keywords) {
      totalMatches += bruteForceCount(doc.title, keyword);
      totalMatches += bruteForceCount(doc.content, keyword);
    }
  }
  return totalMatches;
}

// --- B. DIVIDE & CONQUER ---
function runDivideAndConquer(docs, keywords) {
  if (docs.length === 0) return 0;
  if (docs.length === 1) {
    let matches = 0;
    for (const keyword of keywords) {
      matches += bruteForceCount(docs[0].title, keyword);
      matches += bruteForceCount(docs[0].content, keyword);
    }
    return matches;
  }

  const mid = Math.floor(docs.length / 2);
  const leftMatches = runDivideAndConquer(docs.slice(0, mid), keywords);
  const rightMatches = runDivideAndConquer(docs.slice(mid), keywords);
  
  return leftMatches + rightMatches;
}

// --- C. PURE JS AHO-CORASICK ---
class AhoCorasickAutomaton {
  constructor(keywords) {
    this.gotoFn = { 0: {} };
    this.output = { 0: [] };
    this.fail = {};
    this.stateCount = 0;

    for (const word of keywords) {
      let curr = 0;
      for (let i = 0; i < word.length; i++) {
        const char = word[i];
        if (this.gotoFn[curr][char] === undefined) {
          this.stateCount++;
          this.gotoFn[this.stateCount] = {};
          this.output[this.stateCount] = [];
          this.gotoFn[curr][char] = this.stateCount;
        }
        curr = this.gotoFn[curr][char];
      }
      this.output[curr].push(word);
    }

    const queue = [];
    for (const char in this.gotoFn[0]) {
      const state = this.gotoFn[0][char];
      this.fail[state] = 0;
      queue.push(state);
    }

    while (queue.length > 0) {
      const r = queue.shift();
      for (const char in this.gotoFn[r]) {
        const s = this.gotoFn[r][char];
        queue.push(s);
        let state = this.fail[r];
        while (state > 0 && this.gotoFn[state][char] === undefined) {
          state = this.fail[state];
        }
        if (this.gotoFn[state][char] !== undefined) {
          this.fail[s] = this.gotoFn[state][char];
        } else {
          this.fail[s] = 0;
        }
        this.output[s] = this.output[s].concat(this.output[this.fail[s]]);
      }
    }
  }

  search(text) {
    if (!text) return 0;
    let curr = 0;
    let count = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      while (curr > 0 && this.gotoFn[curr][char] === undefined) {
        curr = this.fail[curr];
      }
      if (this.gotoFn[curr][char] !== undefined) {
        curr = this.gotoFn[curr][char];
      } else {
        curr = 0;
      }
      if (this.output[curr].length > 0) {
        count += this.output[curr].length;
      }
    }
    return count;
  }
}

function runAhoCorasick(docs, matcher) {
  let totalMatches = 0;
  for (const doc of docs) {
    totalMatches += matcher.search(doc.title);
    totalMatches += matcher.search(doc.content);
  }
  return totalMatches;
}

// =====================
// 3. BENCHMARK RUNNER
// =====================
console.log(`\n======================================================`);
console.log(` MEMULAI PENGUJIAN PADA ${articles.length} DOKUMEN ARTIKEL`);
console.log(`======================================================\n`);

function measure(name, fn) {
  fn(); // Warmup
  
  const start = performance.now();
  const matches = fn();
  const end = performance.now();
  
  const timeMs = end - start;
  return { name, time: timeMs, matches };
}

for (const [scenarioName, keywords] of Object.entries(testScenarios)) {
  console.log(`\n--- ${scenarioName} ---`);
  
  const ac = new AhoCorasickAutomaton(keywords);
  
  const results = [];
  results.push(measure("Brute Force", () => runBruteForce(articles, keywords)));
  results.push(measure("Divide & Conquer", () => runDivideAndConquer(articles, keywords)));
  results.push(measure("Aho-Corasick", () => runAhoCorasick(articles, ac)));

  let maxTime = 0;
  results.forEach(r => { if (r.time > maxTime) maxTime = r.time; });
  
  const MAX_BAR_LENGTH = 40;
  results.forEach(r => {
    const name = r.name.padEnd(18, ' ');
    const barLength = Math.max(1, Math.round((r.time / maxTime) * MAX_BAR_LENGTH));
    const bar = '█'.repeat(barLength);
    console.log(`${name} | ${bar} ${r.time.toFixed(2)} ms (Ditemukan: ${r.matches})`);
  });
}
console.log("\nPengujian selesai.");
