(() => {
    const { useState, useEffect, useRef, useSyncExternalStore } = React;
    const items = Object.entries(products).map(([id, p]) => ({ ...p, id }));
    const groups = ['Мотор', 'Подвеска', 'Кузов'];
    const colors = ['#9d54f5', '#36b7d3', '#e6a449'];
    const key = 'garage7:features:v2';
    const read = (k, f) => { try {
        return JSON.parse(localStorage.getItem(k)) ?? f;
    }
    catch {
        return f;
    } };
    const write = (k, v) => { try {
        localStorage.setItem(k, JSON.stringify(v));
        return true;
    }
    catch {
        return false;
    } };
    const themeRead = () => { try {
        return localStorage.getItem('garage7:theme:v2') === 'light' ? 'light' : 'dark';
    }
    catch {
        return 'dark';
    } };
    const defaults = { cart: {}, car: null, profile: { name: '', email: '' }, orders: [], projects: [], draft: { name: 'Мой тюнинг-проект', budget: 150000, ids: [] } };
    let state = { ...defaults, ...read(key, {}), theme: themeRead(), toasts: [] };
    let sequence = 0;
    const listeners = new Set();
    function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
    function update(patch, persist = true) { state = { ...state, ...patch }; if (persist) {
        const { toasts, theme, ...data } = state;
        write(key, data);
    } listeners.forEach(fn => fn()); }
    function useStore() { return useSyncExternalStore(subscribe, () => state); }
    const price = id => { const p = getProductById(id); return p ? calculateFinalPrice(p.price, p.discountPercent) : 0; };
    const total = lines => lines.reduce((sum, l) => sum + price(l.id) * l.qty, 0);
    const linesOf = cart => Object.entries(cart).filter(([id, q]) => getProductById(id)?.isAvailable && Number.isInteger(q) && q > 0).map(([id, qty]) => ({ id, qty }));
    function dismiss(id) { update({ toasts: state.toasts.filter(t => t.id !== id) }, false); }
    function notify(text) { const id = ++sequence; update({ toasts: [...state.toasts.slice(-3), { id, text }] }, false); setTimeout(() => dismiss(id), 4500); }
    function setQty(id, q) { const cart = { ...state.cart }; if (q <= 0)
        delete cart[id];
    else
        cart[id] = Math.min(20, q); update({ cart }); }
    function add(id) { const p = getProductById(id); if (!p?.isAvailable)
        return; const q = state.cart[id] || 0; if (q >= 20) {
        notify('Максимум 20 единиц одной позиции.');
        return;
    } setQty(id, q + 1); notify('В корзину: ' + p.title); }
    function record({ items: lines, shipping = 0, kind = 'Заказ' }, clear = false) { const entry = { id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), date: new Date().toISOString(), kind, items: lines.map(l => ({ id: l.id, qty: l.qty, title: getProductById(l.id)?.title || l.id, price: price(l.id) })), shipping, total: total(lines) + shipping }; update({ orders: [entry, ...state.orders], ...(clear ? { cart: {} } : {}) }); notify('Учебная заявка сохранена в истории.'); }
    window.addEventListener('g7:order', e => record(e.detail));
    window.addEventListener('storage', e => { if (e.key === key || e.key === null)
        update({ ...defaults, ...read(key, {}) }, false); if (e.key === 'garage7:theme:v2' || e.key === null) {
        update({ theme: themeRead() }, false);
        applyTheme(themeRead());
    } });
    function applyTheme(theme) { document.documentElement.dataset.g7Theme = theme; }
    function toggleTheme() { const theme = state.theme === 'dark' ? 'light' : 'dark'; document.documentElement.classList.add('g7-theme-changing'); applyTheme(theme); update({ theme }, false); try {
        localStorage.setItem('garage7:theme:v2', theme);
    }
    catch { } setTimeout(() => document.documentElement.classList.remove('g7-theme-changing'), 400); }
    function Toolbar() { const s = useStore(), page = location.pathname.split('/').pop(); const count = linesOf(s.cart).reduce((a, l) => a + l.qty, 0); return React.createElement("nav", { className: "g7-nav", "aria-label": "\u041D\u043E\u0432\u044B\u0435 \u0432\u043E\u0437\u043C\u043E\u0436\u043D\u043E\u0441\u0442\u0438 \u043C\u0430\u0433\u0430\u0437\u0438\u043D\u0430" },
        [['garage.html', 'Мой гараж'], ['builder.html', 'Тюнинг-проект'], ['account.html', 'Личный кабинет'], ['cart.html', `Корзина (${count})`]].map(([url, label]) => React.createElement("a", { key: url, href: url, "aria-current": page === url ? 'page' : undefined }, label)),
        React.createElement("button", { type: "button", className: "g7-theme", onClick: toggleTheme, "aria-label": s.theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему' }, s.theme === 'dark' ? '☀ Светлая' : '☾ Тёмная')); }
    function AddButton({ id }) { const s = useStore(), p = getProductById(id), q = s.cart[id] || 0; return React.createElement("button", { type: "button", className: "button g7-add", disabled: !p?.isAvailable, onClick: () => add(id), "aria-label": 'В корзину — ' + p?.title }, !p?.isAvailable ? 'Нет в наличии' : q ? `В корзину (+) · ${q}` : 'В корзину'); }
    function Toasts() { const { toasts } = useStore(); return React.createElement("div", { className: "g7-toasts", role: "status", "aria-live": "polite" }, toasts.map(t => React.createElement("div", { className: "g7-toast", key: t.id },
        React.createElement("span", null, t.text),
        React.createElement("button", { type: "button", "aria-label": "\u0417\u0430\u043A\u0440\u044B\u0442\u044C \u0443\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u0435", onClick: () => dismiss(t.id) }, "\u00D7"),
        React.createElement("i", null)))); }
    function MotionEffects() { useEffect(() => { if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window))
        return; const observer = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) {
        e.target.classList.add('g7-visible');
        observer.unobserve(e.target);
    } }), { threshold: 0.08 }); const targets = document.querySelectorAll('main .section:not(:has(.products-grid)), main .product-card, main .section-heading, main .contact-card, main .benefit-card, main .page-heading'); targets.forEach(el => { if (el.getBoundingClientRect().top > innerHeight - 30) {
        el.classList.add('g7-reveal');
        observer.observe(el);
    } }); return () => observer.disconnect(); }, []); return null; }
    function Cursor() { const outer = useRef(null); useEffect(() => { const media = matchMedia('(pointer:fine) and (hover:hover) and (prefers-reduced-motion:no-preference)'); if (!media.matches)
        return; let x = 0, y = 0, rx = 0, ry = 0, frame = 0, active = false; const el = outer.current; function render() { rx += (x - rx) * .24; ry += (y - ry) * .24; el.style.transform = `translate3d(${rx}px,${ry}px,0)`; frame = requestAnimationFrame(render); } function move(e) { if (!active) {
        rx = x = e.clientX;
        ry = y = e.clientY;
        active = true;
        el.classList.add('g7-cursor-on');
    } x = e.clientX; y = e.clientY; el.classList.toggle('g7-cursor-hot', !!e.target.closest('a,button,input,select,textarea,label,summary')); } function hide() { active = false; el.classList.remove('g7-cursor-on'); } document.addEventListener('pointermove', move); document.documentElement.addEventListener('pointerleave', hide); window.addEventListener('blur', hide); render(); return () => { cancelAnimationFrame(frame); document.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', hide); window.removeEventListener('blur', hide); }; }, []); return React.createElement("div", { ref: outer, className: "g7-cursor", "aria-hidden": "true" },
        React.createElement("span", null)); }
    function ProductLine({ id, children }) { const p = getProductById(id); if (!p)
        return null; return React.createElement("div", { className: "g7-line" },
        React.createElement("a", { href: 'product.html?id=' + id },
            React.createElement("img", { src: 'images/products/' + id + '-320.webp', alt: p.alt, loading: "lazy", width: "96", height: "72" })),
        React.createElement("div", { className: "g7-line-info" },
            React.createElement("a", { href: 'product.html?id=' + id },
                React.createElement("strong", null, p.title)),
            React.createElement("span", { className: "field-hint" },
                p.article,
                " \u00B7 ",
                formatPrice(price(id)))),
        children); }
    function Cart() { const s = useStore(), lines = linesOf(s.cart), subtotal = total(lines); const [delivery, setDelivery] = useState('pickup'), [done, setDone] = useState(false); const shipping = delivery === 'courier' && subtotal < 5000 && lines.length ? 350 : 0; return !lines.length ? React.createElement("div", { className: "panel g7-panel" },
        React.createElement("h2", null, done ? 'Учебная заявка оформлена' : 'Корзина пока пуста'),
        React.createElement("p", null, done ? 'Заказ сохранён в личном кабинете. Деньги не списываются.' : 'Добавьте товары из любого раздела каталога.'),
        React.createElement("div", { className: "button-row" },
            React.createElement("a", { className: "button", href: "catalog.html" }, "\u0412 \u043A\u0430\u0442\u0430\u043B\u043E\u0433"),
            done && React.createElement("a", { className: "button button--secondary", href: "account.html#history" }, "\u0418\u0441\u0442\u043E\u0440\u0438\u044F \u0437\u0430\u043A\u0430\u0437\u043E\u0432"))) : React.createElement("div", { className: "g7-layout" },
        React.createElement("section", { className: "panel g7-panel" },
            React.createElement("h2", null, "\u0412\u0430\u0448\u0438 \u0442\u043E\u0432\u0430\u0440\u044B"),
            lines.map(({ id, qty }) => React.createElement(ProductLine, { key: id, id: id },
                React.createElement("div", { className: "g7-qty" },
                    React.createElement("button", { type: "button", onClick: () => setQty(id, qty - 1), disabled: qty <= 1, "aria-label": 'Уменьшить ' + getProductById(id).title }, "\u2212"),
                    React.createElement("output", null, qty),
                    React.createElement("button", { type: "button", onClick: () => setQty(id, qty + 1), disabled: qty >= 20, "aria-label": 'Увеличить ' + getProductById(id).title }, "+")),
                React.createElement("strong", null, formatPrice(price(id) * qty)),
                React.createElement("button", { className: "g7-text-button", type: "button", onClick: () => { setQty(id, 0); notify('Товар удалён из корзины.'); } }, "\u0423\u0434\u0430\u043B\u0438\u0442\u044C"))),
            React.createElement("button", { className: "button button--secondary", onClick: () => { update({ cart: {} }); notify('Корзина очищена.'); } }, "\u041E\u0447\u0438\u0441\u0442\u0438\u0442\u044C \u043A\u043E\u0440\u0437\u0438\u043D\u0443")),
        React.createElement("section", { className: "order-panel g7-panel" },
            React.createElement("h2", null, "\u041E\u0444\u043E\u0440\u043C\u043B\u0435\u043D\u0438\u0435 \u0437\u0430\u043A\u0430\u0437\u0430"),
            React.createElement("form", { className: "g7-form", onSubmit: e => { e.preventDefault(); record({ items: lines, shipping, kind: 'Заказ из корзины' }, true); setDone(true); } },
                React.createElement("label", null,
                    "\u0418\u043C\u044F",
                    React.createElement("input", { name: "name", required: true, minLength: "2", defaultValue: s.profile.name })),
                React.createElement("label", null,
                    "\u042D\u043B\u0435\u043A\u0442\u0440\u043E\u043D\u043D\u0430\u044F \u043F\u043E\u0447\u0442\u0430",
                    React.createElement("input", { name: "email", required: true, type: "email", defaultValue: s.profile.email })),
                React.createElement("label", null,
                    "\u041F\u043E\u043B\u0443\u0447\u0435\u043D\u0438\u0435",
                    React.createElement("select", { value: delivery, onChange: e => setDelivery(e.target.value) },
                        React.createElement("option", { value: "pickup" }, "\u0421\u0430\u043C\u043E\u0432\u044B\u0432\u043E\u0437"),
                        React.createElement("option", { value: "courier" }, "\u041A\u0443\u0440\u044C\u0435\u0440\u0441\u043A\u0430\u044F \u0434\u043E\u0441\u0442\u0430\u0432\u043A\u0430"))),
                React.createElement("p", { className: "field-hint" }, "\u0414\u043E\u0441\u0442\u0430\u0432\u043A\u0430 350 \u20BD, \u043E\u0442 5 000 \u20BD \u2014 \u0431\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u043E."),
                React.createElement("dl", { className: "g7-totals" },
                    React.createElement("dt", null, "\u0422\u043E\u0432\u0430\u0440\u044B"),
                    React.createElement("dd", null, formatPrice(subtotal)),
                    React.createElement("dt", null, "\u0414\u043E\u0441\u0442\u0430\u0432\u043A\u0430"),
                    React.createElement("dd", null, shipping ? formatPrice(shipping) : 'Бесплатно'),
                    React.createElement("dt", null, "\u0418\u0442\u043E\u0433\u043E"),
                    React.createElement("dd", null,
                        React.createElement("strong", null, formatPrice(subtotal + shipping)))),
                React.createElement("label", { className: "check-label" },
                    React.createElement("input", { type: "checkbox", required: true }),
                    " \u0421\u043E\u0433\u043B\u0430\u0441\u0435\u043D \u043D\u0430 \u043E\u0431\u0440\u0430\u0431\u043E\u0442\u043A\u0443 \u0434\u0430\u043D\u043D\u044B\u0445 \u0432 \u0443\u0447\u0435\u0431\u043D\u043E\u0439 \u0444\u043E\u0440\u043C\u0435"),
                React.createElement("button", { className: "button", type: "submit" }, "\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u0437\u0430\u043A\u0430\u0437"),
                React.createElement("p", { className: "field-hint" }, "\u0414\u0435\u043C\u043E\u043D\u0441\u0442\u0440\u0430\u0446\u0438\u044F: \u0434\u0430\u043D\u043D\u044B\u0435 \u0437\u0430\u044F\u0432\u043A\u0438 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u044F\u044E\u0442\u0441\u044F, \u043E\u043F\u043B\u0430\u0442\u0430 \u043D\u0435 \u043F\u0440\u043E\u0438\u0437\u0432\u043E\u0434\u0438\u0442\u0441\u044F.")))); }
    const models = { Toyota: ['Mark II', 'Supra'], Honda: ['Civic', 'Integra', 'Prelude'], Nissan: ['Silvia S15', 'Skyline'], Mazda: ['RX-7'], Mitsubishi: ['Galant'], ВАЗ: ['2101', '2103', '2105', '2106', '2107'] };
    const candidateRules = { 'Toyota|Mark II': ['motor-jz'], 'Toyota|Supra': ['body-kit', 'motor-jz'], 'Honda|Civic': ['motor-k20'], 'Honda|Integra': ['motor-k20'], 'Honda|Prelude': ['motor-k20'], 'Nissan|Silvia S15': ['body-hood'], 'Nissan|Skyline': ['suspension-bc'], 'Mazda|RX-7': ['suspension-tein'], 'Mitsubishi|Galant': ['body-galant'], 'ВАЗ|2101': ['motor-vaz'], 'ВАЗ|2103': ['motor-vaz'], 'ВАЗ|2105': ['motor-vaz'], 'ВАЗ|2106': ['motor-vaz'], 'ВАЗ|2107': ['motor-vaz'] };
    const candidates = car => car ? (candidateRules[car.make + '|' + car.model] || []) : [];
    function Garage() { const s = useStore(); const [make, setMake] = useState(s.car?.make || 'Toyota'), [model, setModel] = useState(s.car?.model || 'Mark II'), [year, setYear] = useState(s.car?.year || 2000), [only, setOnly] = useState(true); const ids = candidates(s.car); return React.createElement(React.Fragment, null,
        React.createElement("div", { className: "g7-layout" },
            React.createElement("section", { className: "panel g7-panel" },
                React.createElement("h2", null, "\u0412\u0430\u0448 \u0430\u0432\u0442\u043E\u043C\u043E\u0431\u0438\u043B\u044C"),
                React.createElement("form", { className: "g7-form", onSubmit: e => { e.preventDefault(); update({ car: { make, model, year: Number(year) } }); setOnly(true); notify('Автомобиль сохранён.'); } },
                    React.createElement("label", null,
                        "\u041C\u0430\u0440\u043A\u0430",
                        React.createElement("select", { value: make, onChange: e => { setMake(e.target.value); setModel(models[e.target.value][0]); } }, Object.keys(models).map(m => React.createElement("option", { key: m }, m)))),
                    React.createElement("label", null,
                        "\u041C\u043E\u0434\u0435\u043B\u044C",
                        React.createElement("select", { value: model, onChange: e => setModel(e.target.value) }, models[make].map(m => React.createElement("option", { key: m }, m)))),
                    React.createElement("label", null,
                        "\u0413\u043E\u0434 \u0432\u044B\u043F\u0443\u0441\u043A\u0430",
                        React.createElement("input", { type: "number", min: "1950", max: new Date().getFullYear(), step: "1", required: true, value: year, onChange: e => setYear(e.target.value) })),
                    React.createElement("button", { className: "button", type: "submit" }, "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0430\u0432\u0442\u043E\u043C\u043E\u0431\u0438\u043B\u044C"))),
            React.createElement("section", { className: "panel g7-panel" },
                React.createElement("p", { className: "eyebrow" }, "\u0421\u043E\u0445\u0440\u0430\u043D\u0451\u043D\u043D\u044B\u0439 \u0430\u0432\u0442\u043E\u043C\u043E\u0431\u0438\u043B\u044C"),
                React.createElement("h2", null, s.car ? `${s.car.make} ${s.car.model} · ${s.car.year}` : 'Автомобиль не выбран'),
                React.createElement("p", null, "\u0414\u0435\u043C\u043E\u043D\u0441\u0442\u0440\u0430\u0446\u0438\u043E\u043D\u043D\u044B\u0439 \u043F\u043E\u0434\u0431\u043E\u0440 \u043F\u043E \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u044E \u043C\u043E\u0434\u0435\u043B\u0438 \u0438 \u0442\u0435\u043C\u0430\u0442\u0438\u043A\u0435 \u0442\u043E\u0432\u0430\u0440\u0430. \u0413\u043E\u0434 \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u0435\u0442\u0441\u044F \u0432 \u043F\u0440\u043E\u0444\u0438\u043B\u0435; \u0442\u043E\u0447\u043D\u0430\u044F \u043F\u0440\u0438\u043C\u0435\u043D\u0438\u043C\u043E\u0441\u0442\u044C \u043F\u043E \u0433\u043E\u0434\u0443, \u043A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u0430\u0446\u0438\u0438 \u0438 VIN \u043D\u0435 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0430\u0435\u0442\u0441\u044F."),
                s.car && React.createElement("button", { type: "button", className: "button button--secondary", onClick: () => { update({ car: null }); notify('Автомобиль удалён.'); } }, "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0430\u0432\u0442\u043E\u043C\u043E\u0431\u0438\u043B\u044C"))),
        React.createElement("section", { className: "section panel g7-panel" },
            React.createElement("h2", null, "\u041F\u043E\u0434\u0431\u043E\u0440 \u0438\u0437 \u043A\u0430\u0442\u0430\u043B\u043E\u0433\u0430"),
            React.createElement("div", { className: "button-row" },
                React.createElement("button", { type: "button", className: "button button--secondary", "aria-pressed": only, onClick: () => setOnly(true) },
                    "\u041F\u043E \u0430\u0432\u0442\u043E\u043C\u043E\u0431\u0438\u043B\u044E (",
                    ids.length,
                    ")"),
                React.createElement("button", { type: "button", className: "button button--secondary", "aria-pressed": !only, onClick: () => setOnly(false) },
                    "\u0412\u0441\u0435 \u0442\u043E\u0432\u0430\u0440\u044B (",
                    items.length,
                    ")")),
            only && !ids.length ? React.createElement("p", null, "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u0435 \u0430\u0432\u0442\u043E\u043C\u043E\u0431\u0438\u043B\u044C \u0434\u043B\u044F \u043F\u043E\u0434\u0431\u043E\u0440\u0430 \u0438\u043B\u0438 \u043E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0432\u0441\u0435 \u0442\u043E\u0432\u0430\u0440\u044B.") : (only ? ids : items.map(p => p.id)).map(id => React.createElement(ProductLine, { key: id, id: id },
                React.createElement("span", { className: "field-hint" }, ids.includes(id) ? 'Кандидат для проверки' : 'Применимость не проверена'),
                React.createElement(AddButton, { id: id }))))); }
    function Builder() { const s = useStore(), draft = s.draft, chosen = draft.ids.filter(id => getProductById(id)); const sums = groups.map(g => chosen.filter(id => getProductById(id).category === g).reduce((v, id) => v + price(id), 0)), sum = sums.reduce((a, b) => a + b, 0); const budget = Number(draft.budget) || 0; let offset = 0; const change = patch => update({ draft: { ...state.draft, ...patch } }); return React.createElement("div", { className: "g7-layout" },
        React.createElement("section", { className: "panel g7-panel" },
            React.createElement("h2", null, "\u041A\u043E\u043C\u043F\u043B\u0435\u043A\u0442\u0443\u044E\u0449\u0438\u0435"),
            React.createElement("p", { className: "field-hint" }, "\u041C\u043E\u0436\u043D\u043E \u0432\u044B\u0431\u0440\u0430\u0442\u044C \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u0434\u0435\u0442\u0430\u043B\u0435\u0439 \u0432 \u043A\u0430\u0436\u0434\u043E\u043C \u0440\u0430\u0437\u0434\u0435\u043B\u0435. \u0421\u043E\u0432\u043C\u0435\u0441\u0442\u0438\u043C\u043E\u0441\u0442\u044C \u0442\u0440\u0435\u0431\u0443\u0435\u0442\u0441\u044F \u043F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E."),
            groups.map(group => React.createElement("fieldset", { key: group, className: "g7-choice-group" },
                React.createElement("legend", null, group),
                items.filter(p => p.category === group).map(p => React.createElement("label", { className: "g7-choice", key: p.id },
                    React.createElement("input", { type: "checkbox", checked: chosen.includes(p.id), onChange: e => change({ ids: e.target.checked ? [...chosen, p.id] : chosen.filter(id => id !== p.id) }) }),
                    React.createElement("img", { src: 'images/products/' + p.id + '-320.webp', alt: "", width: "80", height: "60" }),
                    React.createElement("span", null,
                        p.title,
                        React.createElement("small", null, formatPrice(price(p.id))))))))),
        React.createElement("section", { className: "panel g7-panel" },
            React.createElement("h2", null, "\u0411\u044E\u0434\u0436\u0435\u0442 \u043F\u0440\u043E\u0435\u043A\u0442\u0430"),
            React.createElement("div", { className: "g7-form" },
                React.createElement("label", null,
                    "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u043F\u0440\u043E\u0435\u043A\u0442\u0430",
                    React.createElement("input", { maxLength: "80", value: draft.name, onChange: e => change({ name: e.target.value }) })),
                React.createElement("label", null,
                    "\u0411\u044E\u0434\u0436\u0435\u0442, \u20BD",
                    React.createElement("input", { type: "number", min: "0", step: "1000", value: draft.budget, onChange: e => change({ budget: e.target.value }) }))),
            React.createElement("svg", { className: "g7-chart", viewBox: "0 0 200 200", role: "img", "aria-label": groups.map((g, i) => g + ': ' + formatPrice(sums[i])).join(', ') },
                React.createElement("circle", { cx: "100", cy: "100", r: "74", fill: "none", stroke: "var(--line)", strokeWidth: "25" }),
                sums.map((v, i) => { const length = sum ? v / sum * 100 : 0, old = offset; offset += length; return v > 0 && React.createElement("circle", { key: i, cx: "100", cy: "100", r: "74", pathLength: "100", fill: "none", stroke: colors[i], strokeWidth: "25", strokeDasharray: `${length} ${100 - length}`, strokeDashoffset: -old, transform: "rotate(-90 100 100)" }); }),
                React.createElement("text", { x: "100", y: "97", textAnchor: "middle", fill: "var(--ink)", fontSize: "15", fontWeight: "700" }, formatPrice(sum)),
                React.createElement("text", { x: "100", y: "118", textAnchor: "middle", fill: "var(--muted)", fontSize: "10" },
                    chosen.length,
                    " \u043F\u043E\u0437\u0438\u0446\u0438\u0439")),
            React.createElement("dl", { className: "g7-totals" },
                groups.map((g, i) => React.createElement(React.Fragment, { key: g },
                    React.createElement("dt", null,
                        React.createElement("i", { className: "g7-dot", style: { background: colors[i] } }),
                        g),
                    React.createElement("dd", null, formatPrice(sums[i])))),
                React.createElement("dt", null, "\u0418\u0442\u043E\u0433\u043E"),
                React.createElement("dd", null,
                    React.createElement("strong", null, formatPrice(sum))),
                React.createElement("dt", null, sum > budget ? 'Сверх бюджета' : 'Остаток бюджета'),
                React.createElement("dd", { className: sum > budget ? 'g7-warning' : '' }, formatPrice(Math.abs(budget - sum)))),
            React.createElement("div", { className: "g7-progress", "aria-label": "\u0418\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u043D\u0438\u0435 \u0431\u044E\u0434\u0436\u0435\u0442\u0430" },
                React.createElement("i", { style: { width: Math.min(100, budget ? sum / budget * 100 : sum ? 100 : 0) + '%', background: sum > budget ? '#db6678' : undefined } })),
            React.createElement("div", { className: "button-row" },
                React.createElement("button", { className: "button", type: "button", disabled: !chosen.length || !draft.name.trim(), onClick: () => { const entry = { ...draft, name: draft.name.trim(), budget, ids: chosen, id: Date.now().toString(), date: new Date().toISOString() }; update({ projects: [entry, ...state.projects] }); notify('Тюнинг-проект сохранён в кабинете.'); } }, "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u043F\u0440\u043E\u0435\u043A\u0442"),
                React.createElement("button", { className: "button button--secondary", type: "button", disabled: !chosen.length, onClick: () => { chosen.forEach(add); notify('Детали проекта добавлены в корзину.'); } }, "\u0412\u0441\u0451 \u0432 \u043A\u043E\u0440\u0437\u0438\u043D\u0443"),
                React.createElement("button", { className: "button button--secondary", type: "button", onClick: () => change({ ids: [] }) }, "\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C \u0434\u0435\u0442\u0430\u043B\u0438")))); }
    function Account() { const s = useStore(), [tab, setTab] = useState(location.hash === '#history' ? 'history' : 'profile'), [name, setName] = useState(s.profile.name), [email, setEmail] = useState(s.profile.email); const favorites = read('garage7:favorites:v1', []).filter(id => getProductById(id)); return React.createElement("section", { className: "panel g7-panel" },
        React.createElement("div", { className: "button-row g7-tabs", "aria-label": "\u0420\u0430\u0437\u0434\u0435\u043B\u044B \u043A\u0430\u0431\u0438\u043D\u0435\u0442\u0430" }, [['profile', 'Профиль'], ['history', `История (${s.orders.length})`], ['favorites', `Избранное (${favorites.length})`], ['projects', `Проекты (${s.projects.length})`]].map(([id, label]) => React.createElement("button", { type: "button", key: id, className: "button button--secondary", "aria-pressed": tab === id, onClick: () => setTab(id) }, label))),
        tab === 'profile' && React.createElement(React.Fragment, null,
            React.createElement("h2", null, "\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u043F\u0440\u043E\u0444\u0438\u043B\u044C"),
            React.createElement("p", null, "\u0414\u0430\u043D\u043D\u044B\u0435 \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u044E\u0442\u0441\u044F \u0442\u043E\u043B\u044C\u043A\u043E \u0432 \u044D\u0442\u043E\u043C \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0435. \u0421\u0435\u0440\u0432\u0435\u0440\u043D\u0430\u044F \u0430\u0432\u0442\u043E\u0440\u0438\u0437\u0430\u0446\u0438\u044F \u043D\u0435 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0435\u0442\u0441\u044F."),
            React.createElement("form", { className: "g7-form g7-profile", onSubmit: e => { e.preventDefault(); update({ profile: { name: name.trim(), email } }); notify('Профиль сохранён.'); } },
                React.createElement("label", null,
                    "\u0418\u043C\u044F",
                    React.createElement("input", { value: name, minLength: "2", maxLength: "100", required: true, onChange: e => setName(e.target.value) })),
                React.createElement("label", null,
                    "Email",
                    React.createElement("input", { type: "email", value: email, onChange: e => setEmail(e.target.value) })),
                React.createElement("button", { className: "button" }, "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u043F\u0440\u043E\u0444\u0438\u043B\u044C")),
            React.createElement("p", null,
                React.createElement("a", { href: "garage.html" }, s.car ? `Мой автомобиль: ${s.car.make} ${s.car.model}` : 'Добавить автомобиль'))),
        tab === 'history' && React.createElement(React.Fragment, null,
            React.createElement("h2", null, "\u0418\u0441\u0442\u043E\u0440\u0438\u044F \u0443\u0447\u0435\u0431\u043D\u044B\u0445 \u0437\u0430\u044F\u0432\u043E\u043A"),
            !s.orders.length && React.createElement("p", null, "\u041F\u043E\u043A\u0430 \u043D\u0435\u0442 \u043E\u0444\u043E\u0440\u043C\u043B\u0435\u043D\u043D\u044B\u0445 \u0437\u0430\u043A\u0430\u0437\u043E\u0432."),
            s.orders.map(o => React.createElement("details", { className: "g7-history", key: o.id },
                React.createElement("summary", null,
                    o.kind,
                    " \u00B7 ",
                    new Date(o.date).toLocaleString('ru-RU'),
                    " \u00B7 ",
                    formatPrice(o.total)),
                o.items.map(l => React.createElement("p", { key: l.id },
                    React.createElement("a", { href: 'product.html?id=' + l.id }, l.title),
                    " \u00D7 ",
                    l.qty,
                    " \u2014 ",
                    formatPrice(l.price * l.qty))),
                o.shipping > 0 && React.createElement("p", null,
                    "\u0414\u043E\u0441\u0442\u0430\u0432\u043A\u0430: ",
                    formatPrice(o.shipping)),
                React.createElement("p", { className: "field-hint" }, "\u0423\u0447\u0435\u0431\u043D\u0430\u044F \u0437\u0430\u044F\u0432\u043A\u0430, \u0431\u0435\u0437 \u043E\u043F\u043B\u0430\u0442\u044B.")))),
        tab === 'favorites' && React.createElement(React.Fragment, null,
            React.createElement("h2", null, "\u0418\u0437\u0431\u0440\u0430\u043D\u043D\u044B\u0435 \u0442\u043E\u0432\u0430\u0440\u044B"),
            !favorites.length && React.createElement("p", null,
                "\u0414\u043E\u0431\u0430\u0432\u044C\u0442\u0435 \u0442\u043E\u0432\u0430\u0440\u044B \u0432 \u0438\u0437\u0431\u0440\u0430\u043D\u043D\u043E\u0435 \u0432 ",
                React.createElement("a", { href: "catalog.html" }, "\u043A\u0430\u0442\u0430\u043B\u043E\u0433\u0435"),
                "."),
            favorites.map(id => React.createElement(ProductLine, { key: id, id: id },
                React.createElement(AddButton, { id: id }),
                React.createElement("button", { type: "button", className: "g7-text-button", onClick: () => { write('garage7:favorites:v1', favorites.filter(f => f !== id)); notify('Товар удалён из избранного.'); } }, "\u0423\u0434\u0430\u043B\u0438\u0442\u044C")))),
        tab === 'projects' && React.createElement(React.Fragment, null,
            React.createElement("h2", null, "\u0421\u043E\u0445\u0440\u0430\u043D\u0451\u043D\u043D\u044B\u0435 \u043F\u0440\u043E\u0435\u043A\u0442\u044B"),
            !s.projects.length && React.createElement("p", null,
                "\u0421\u043E\u0437\u0434\u0430\u0439\u0442\u0435 \u043F\u0440\u043E\u0435\u043A\u0442 \u0432 ",
                React.createElement("a", { href: "builder.html" }, "\u043A\u043E\u043D\u0441\u0442\u0440\u0443\u043A\u0442\u043E\u0440\u0435"),
                "."),
            s.projects.map(p => React.createElement("div", { className: "g7-history", key: p.id },
                React.createElement("h3", null, p.name),
                React.createElement("p", null,
                    p.ids.length,
                    " \u0434\u0435\u0442\u0430\u043B\u0435\u0439 \u00B7 ",
                    formatPrice(p.ids.reduce((v, id) => v + price(id), 0)),
                    " \u00B7 \u0431\u044E\u0434\u0436\u0435\u0442 ",
                    formatPrice(p.budget)),
                React.createElement("div", { className: "button-row" },
                    React.createElement("a", { className: "button", href: "builder.html", onClick: () => update({ draft: { name: p.name, budget: p.budget, ids: p.ids } }) }, "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0432 \u043A\u043E\u043D\u0441\u0442\u0440\u0443\u043A\u0442\u043E\u0440\u0435"),
                    React.createElement("button", { type: "button", className: "button button--secondary", onClick: () => { update({ projects: state.projects.filter(x => x.id !== p.id) }); notify('Проект удалён.'); } }, "\u0423\u0434\u0430\u043B\u0438\u0442\u044C")))))); }
    function mount(el, component) { if (el)
        ReactDOM.createRoot(el).render(component); }
    applyTheme(state.theme);
    mount(document.getElementById('g7-toolbar'), React.createElement(Toolbar, null));
    const page = document.getElementById('g7-page');
    if (page) {
        const Component = { cart: Cart, garage: Garage, builder: Builder, account: Account }[page.dataset.page];
        if (Component)
            mount(page, React.createElement(Component, null));
    }
    document.querySelectorAll('.product-card[data-product-id]').forEach(card => { const id = card.dataset.productId, slot = document.createElement('div'); slot.className = 'g7-add-slot'; (card.querySelector('.button-row') || card.querySelector('.product-card__body')).append(slot); mount(slot, React.createElement(AddButton, { id: id })); });
    const productActions = document.querySelector('.product-intro__content .button-row');
    if (productActions) {
        const requested = new URLSearchParams(location.search).get('id'), id = getProductById(requested) ? requested : 'brake-disc', slot = document.createElement('div');
        productActions.append(slot);
        mount(slot, React.createElement(AddButton, { id: id }));
    }
    const globals = document.createElement('div');
    document.body.append(globals);
    mount(globals, React.createElement(React.Fragment, null,
        React.createElement(Toasts, null),
        React.createElement(MotionEffects, null),
        React.createElement(Cursor, null)));
    // Original comparison and favorite messages remain in their existing status area, with an extra toast.
    const status = document.getElementById('catalog-action-status');
    if (status) {
        new MutationObserver(() => { const text = status.textContent.trim(); if (text)
            notify(text); }).observe(status, { childList: true, subtree: true, characterData: true });
    }
})();
