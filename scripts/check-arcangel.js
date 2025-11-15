(async ()=>{
  const check = async (q) => {
    try {
      const enc = encodeURIComponent(q);
      const artistSearchUrl = `https://itunes.apple.com/search?term=${enc}&entity=musicArtist&attribute=artistTerm&limit=5`;
      const arRes = await (await fetch(artistSearchUrl)).json();
      console.log('artist search for', q, '=>', arRes.resultCount, 'artists');
      if (arRes.resultCount > 0) {
        console.log('artistIds:', arRes.results.map(r => r.artistId));
        const artistId = arRes.results[0].artistId;
        const lookup = `https://itunes.apple.com/lookup?id=${artistId}&entity=song&limit=200`;
        const sres = await (await fetch(lookup)).json();
        const songs = sres.results || [];
        const previews = songs.filter(s => s.previewUrl);
        console.log('lookup songs', songs.length, ' previews', previews.length);
      }
      const termUrl = `https://itunes.apple.com/search?term=${enc}&entity=song&limit=200`;
      const tres = await (await fetch(termUrl)).json();
      const tresults = tres.results || [];
      console.log('term search songs', tresults.length, 'with previews', tresults.filter(r => r.previewUrl).length);
    } catch (err) {
      console.error('error checking', q, err);
    }
  };
  await check('Arcangel');
  console.log('---');
  await check('Arcángel');
})();
