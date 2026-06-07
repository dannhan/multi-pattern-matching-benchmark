const fs = require('fs');

function cleanHTML(htmlString) {
  if (!htmlString) return "";
  return htmlString.replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim();
}

console.log("Memulai pra-pemrosesan 719 data asli...");

try {
  const rawData = JSON.parse(fs.readFileSync('./articles.json', 'utf8'));

  const cleanedData = rawData.map(doc => {
    return {
      id: doc.id,
      title: doc.title ? doc.title.toLowerCase() : "",
      content: cleanHTML(doc.content).toLowerCase()
    };
  });

  fs.writeFileSync('./cleaned_articles.json', JSON.stringify(cleanedData, null, 2));
  console.log(`[✔] Berhasil membersihkan dan mempertahankan struktur ${cleanedData.length} artikel!`);
} catch (error) {
  console.error("Gagal melakukan pra-pemrosesan:", error.message);
}
