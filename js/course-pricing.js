(() => {
  'use strict';

  const japanese = document.documentElement.lang === 'ja';
  const copy = japanese ? {
    categories: ['社会人', '高校生', '中学生', '小学生', '未就学児'],
    classes: ['個人レッスン（1名）', 'ペアレッスン（2名）', '少人数クラス（3名）', '個別学習サポート（1名）', 'セミレギュラー（3〜5名）', 'レギュラー（6〜10名）', '月額通い放題（1名）'],
    monthly: '月額', perChapter: '1回の授業で1課進む場合の目安です。', monthlyRate: '月額料金',
    sessionRate: '1回あたり', sessions: count => `${count}回`,
    estimate: level => level === 'N5' ? '基礎からN5までの費用の目安' : 'N4コースの費用の目安',
    detail: level => `${level}の料金内訳`, prep: 'JLPT試験対策', exam: '別途料金',
    module: index => `第${index}課程`, chapter: range => `第${range}課`,
    basic: '（初級）', intermediate: '（中級）',
  } : {
    categories: ['Karyawan', 'SMA', 'SMP', 'SD', 'TK'],
    monthly: 'Per bulan', perChapter: 'Estimasi memakai 1 pertemuan untuk setiap bab.', monthlyRate: 'Tarif per bulan',
    sessionRate: 'Tarif per sesi', sessions: count => `${count} sesi`,
    estimate: level => level === 'N5' ? 'Estimasi total dari nol sampai N5' : 'Estimasi total N4',
    detail: level => 'Rincian tarif ' + level, prep: 'Pre JLPT', exam: 'Biaya terpisah',
    module: index => 'Modul ' + index, chapter: range => 'Bab ' + range,
    basic: ' (Shokyuu)', intermediate: ' (Chukyuu)',
  };
  const categories = copy.categories;
  const classes = [
    { label: 'Privat (1 orang)', starts: [326700, 306700, 286700, 266700, 246700], step: 10000 },
    { label: 'Semi Privat (2 orang)', starts: [363000, 343000, 323000, 303000, 283000], step: 10000, groupClass: true },
    { label: 'Grup Kecil (3 orang)', starts: [399300, 379300, 359300, 339300, 319300], step: 10000, groupClass: true },
    { label: 'Bimbel (1 orang)', starts: [135000, 130000, 125000, 120000], step: 5000 },
    { label: 'Semi Reguler (3–5 orang)', starts: [90000, 80000, 70000, 60000], step: 5000, groupClass: true },
    { label: 'Reguler (6–10 orang)', starts: [80000, 70000, 60000, 50000], step: 5000, groupClass: true },
    { label: 'Belajar Sepuasnya (1 orang)', starts: [2000000, 1750000, 1500000, 1250000], step: 25000, monthly: true }
  ];
  const chapters = ['1–6', '7–12', '13–18', '19–25', '26–31', '32–37', '38–43', '44–50', '1–6', '7–12', '13–18', '19–24'];
  const sessionsByChapterRange = chapters.map(range => {
    const [first, last] = range.split('–').map(Number);
    return last - first + 1;
  });
  const formatter = new Intl.NumberFormat(japanese ? 'ja-JP' : 'id-ID');
  const rupiah = price => (japanese ? 'IDR ' : 'Rp ') + formatter.format(price);
  const fees = { registration: 100000, guidebook: 50000 };
  const get = id => document.getElementById(id);
  const classSelect = get('kelas');
  const categorySelect = get('peserta');
  const jlptSelect = get('jlpt');
  const classOptions = classes.map(({ label, starts, monthly = false }, index) => ({
    label: japanese ? copy.classes[index] : label,
    index,
    lowestRate: Math.min(...starts),
    monthly,
  }));
  classOptions.sort((a, b) => Number(a.monthly) - Number(b.monthly) || a.lowestRate - b.lowestRate);
  classOptions.forEach(({ label, index }) => classSelect.add(new Option(label, index)));
  classSelect.selectedIndex = 0;
  document.querySelectorAll('[data-fee]').forEach(cell => {
    cell.textContent = rupiah(fees[cell.dataset.fee]);
  });

  function fillCategories() {
    const previous = categorySelect.value;
    const { starts } = classes[classSelect.value];
    categorySelect.replaceChildren(...categories.slice(0, starts.length).map((name, index) => new Option(name, index)));
    if ([...categorySelect.options].some(option => option.value === previous)) {
      categorySelect.value = previous;
    }
  }

  function showPrices() {
    const { starts, step, monthly, groupClass } = classes[classSelect.value];
    const group = jlptSelect.value;
    const moduleOffset = group === 'N4' ? 5 : 0;
    const chapterOffset = group === 'N4' ? 4 : 0;
    const basePrice = starts[categorySelect.selectedIndex];
    const modules = sessionsByChapterRange.slice(chapterOffset, chapterOffset + 4).map((sessions, index) => {
      const rate = basePrice + (moduleOffset + index) * step;
      return { sessions, rate, cost: rate * sessions };
    });
    const subtotal = modules.reduce((sum, { cost }) => sum + cost, 0);
    const sessionCount = modules.reduce((sum, { sessions }) => sum + sessions, 0);
    get('ringkasan').textContent = monthly ? copy.monthly : copy.perChapter;
    get('catatan-kelas-grup').hidden = !groupClass;
    get('judul-estimasi').textContent = copy.estimate(group);
    get('estimasi').hidden = Boolean(monthly);
    get('estimasi-bulanan').hidden = !monthly;
    get('label-subtotal').textContent = group + ' · ' + copy.sessions(sessionCount);
    get('subtotal-level').textContent = rupiah(subtotal);
    get('total-belajar').textContent = rupiah(subtotal + fees.registration + fees.guidebook);
    get('judul-rincian').textContent = copy.detail(group);
    get('satuan-tarif').textContent = monthly ? copy.monthlyRate : copy.sessionRate;
    get('kolom-biaya-modul').hidden = Boolean(monthly);
    get('tarif').innerHTML = Array.from({ length: 5 }, (_, index) => {
      const isPrep = index === 4;
      const material = isPrep ? copy.exam : copy.chapter(chapters[chapterOffset + index]);
      const module = isPrep ? copy.prep : copy.module(index + 1);
      const price = isPrep ? basePrice + (moduleOffset + index) * step : modules[index].rate;
      let details = material;
      let moduleCost = '';
      if (!monthly) {
        if (isPrep) {
          moduleCost = '<td>—</td>';
        } else {
          const { sessions, cost } = modules[index];
          details += '<span class="module-sessions">' + copy.sessions(sessions) + '</span>';
          moduleCost = '<td>' + rupiah(cost) + '</td>';
        }
      }
      return '<tr><th scope="row">' + module + '</th><td>' + details + '</td><td class="module-rate">' + rupiah(price) + '</td>' + moduleCost + '</tr>';
    }).join('');
  }

  classSelect.addEventListener('change', () => {
    fillCategories();
    showPrices();
  });
  categorySelect.addEventListener('change', showPrices);
  jlptSelect.addEventListener('change', showPrices);
  fillCategories();
  showPrices();
  const milestones = { 4: 'N5', 8: 'N4', 12: 'N3' };
  get('level').innerHTML = chapters.map((chapter, index) => {
    const level = index + 1;
    const book = level === 1 ? copy.basic : level === 9 ? copy.intermediate : '';
    return '<tr><th scope="row">' + level + '</th><td>' + copy.chapter(chapter) + book + '</td><td>' + (milestones[level] || '—') + '</td><td>' + rupiah(80000 + index * 5000) + '</td></tr>';
  }).join('');

  const thumbnails = [...document.querySelectorAll('.course-gallery img')];
  const viewer = get('viewer');
  let activeIndex = 0;
  function showPhoto(index) {
    activeIndex = (index + thumbnails.length) % thumbnails.length;
    const photo = thumbnails[activeIndex];
    get('active-photo').src = photo.src;
    get('active-photo').alt = photo.alt;
    get('caption').textContent = photo.alt;
    get('counter').textContent = (activeIndex + 1) + ' / ' + thumbnails.length;
  }
  thumbnails.forEach((photo, index) => {
    photo.parentElement.addEventListener('click', () => {
      showPhoto(index);
      viewer.showModal();
    });
  });
  get('prev').addEventListener('click', () => showPhoto(activeIndex - 1));
  get('next').addEventListener('click', () => showPhoto(activeIndex + 1));
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') showPhoto(activeIndex - 1);
    if (event.key === 'ArrowRight') showPhoto(activeIndex + 1);
  });
})();
