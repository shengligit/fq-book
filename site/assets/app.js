const search = document.querySelector('#search');
const categoryFilter = document.querySelector('#category-filter');
const typeFilter = document.querySelector('#type-filter');
const pricingFilter = document.querySelector('#pricing-filter');
const clearButton = document.querySelector('#clear-filters');
const resultCount = document.querySelector('#result-count');
const cards = [...document.querySelectorAll('[data-resource]')];
const sections = [...document.querySelectorAll('[data-category-section]')];

function applyFilters() {
  if (!search) return;
  const query = search.value.trim().toLowerCase();
  let visible = 0;
  for (const card of cards) {
    const matches = (!query || card.dataset.search.includes(query))
      && (!categoryFilter.value || card.dataset.category === categoryFilter.value)
      && (!typeFilter.value || card.dataset.type === typeFilter.value)
      && (!pricingFilter.value || card.dataset.pricing === pricingFilter.value);
    card.hidden = !matches;
    if (matches) visible += 1;
  }
  for (const section of sections) {
    section.hidden = ![...section.querySelectorAll('[data-resource]')].some((card) => !card.hidden);
  }
  resultCount.textContent = visible === cards.length
    ? `显示全部 ${cards.length} 个资源`
    : `找到 ${visible} 个资源`;
}

for (const control of [search, categoryFilter, typeFilter, pricingFilter]) {
  control?.addEventListener('input', applyFilters);
  control?.addEventListener('change', applyFilters);
}

clearButton?.addEventListener('click', () => {
  search.value = '';
  categoryFilter.value = '';
  typeFilter.value = '';
  pricingFilter.value = '';
  applyFilters();
  search.focus();
});

document.addEventListener('keydown', (event) => {
  if (event.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName ?? '')) {
    event.preventDefault();
    search?.focus();
  }
});
