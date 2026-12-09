import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, MapPin, Armchair, UtensilsCrossed, WifiOff } from 'lucide-react';
import { useSession } from '../../context/SessionContext';
import { useMenu } from '../../context/MenuContext';
import { useCart } from '../../context/CartContext';
import useDebounce from '../../hooks/useDebounce';
import { MenuSkeleton } from '../../components/Skeletons';
import EmptyState from '../../components/EmptyState';
import Button from '../../components/Button';
import SmartImg from '../../components/SmartImg';
import FoodMark from '../../components/FoodMark';
import { AddControl } from '../../components/QtyStepper';
import { formatCurrency, firstName } from '../../utils/format';
import { tap } from '../../utils/haptics';
import MenuItemCard from './MenuItemCard';
import OffersStrip from './OffersStrip';
import ItemSheet from './ItemSheet';

export default function MenuPage() {
  const { session } = useSession();
  const { items, categories, loading, error, reload } = useMenu();
  const cart = useCart();
  const [query, setQuery] = useState('');
  const q = useDebounce(query, 200).trim().toLowerCase();
  const [vegOnly, setVegOnly] = useState(false);
  const [open, setOpen] = useState(null);
  const [active, setActive] = useState('');
  const sections = useRef({});
  const chips = useRef({});

  const { restaurant, outletInfo } = session;
  const hasVeg = items.some((i) => i.foodType);
  const hello = firstName(session.session.name);

  const visible = useMemo(
    () => items.filter((i) => (!vegOnly || i.foodType === 'veg') && (!q || `${i.name} ${i.description} ${i.category}`.toLowerCase().includes(q))),
    [items, vegOnly, q]
  );
  const grouped = useMemo(() => {
    const order = categories.length ? categories : [...new Set(visible.map((i) => i.category))];
    return order.map((name) => ({ name, items: visible.filter((i) => i.category === name) })).filter((g) => g.items.length);
  }, [visible, categories]);
  const picks = useMemo(() => items.filter((i) => i.bestSeller || i.chefsChoice).slice(0, 10), [items]);
  const showPicks = !q && !vegOnly && picks.length > 0;
  const searching = !!q || vegOnly;

  // highlight the category that is on screen while scrolling
  useEffect(() => {
    if (searching || !grouped.length) return undefined;
    const obs = new IntersectionObserver((entries) => {
      const seen = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (seen[0]) setActive(seen[0].target.dataset.cat);
    }, { rootMargin: '-120px 0px -65% 0px' });
    Object.values(sections.current).forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, [grouped, searching]);

  useEffect(() => { chips.current[active]?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }, [active]);

  const jump = (name) => { setActive(name); sections.current[name]?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

  return (
    <>
      <header className="mhero">
        <div className="mhero__row">
          <div className="mhero__logo">{restaurant.logo ? <SmartImg src={restaurant.logo} width={120} alt="" /> : <span>{restaurant.name.slice(0, 1)}</span>}</div>
          <div className="mhero__title"><h1>{restaurant.name}</h1><p><MapPin size={13} /> {outletInfo.name}</p></div>
          <div className="table-pill"><Armchair size={15} /> {session.session.table}</div>
        </div>
        <p className="mhero__hello">{hello ? `Hi ${hello}, what are you craving?` : 'What are you craving today?'}</p>
        <label className="msearch">
          <Search size={18} />
          <input type="search" placeholder="Search dishes" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search the menu" />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search"><X size={16} /></button>}
        </label>
      </header>

      <div className="catbar">
        <div className="catbar__chips">
          {!searching && grouped.map((g) => (
            <button key={g.name} type="button" ref={(el) => { chips.current[g.name] = el; }} className={`catchip ${active === g.name ? 'is-active' : ''}`} onClick={() => jump(g.name)}>{g.name}</button>
          ))}
          {searching && <span className="catbar__count">{visible.length} result{visible.length === 1 ? '' : 's'}</span>}
        </div>
        {hasVeg && (
          <button type="button" className={`vegtoggle ${vegOnly ? 'is-on' : ''}`} onClick={() => setVegOnly((v) => !v)} aria-pressed={vegOnly}>
            <span className="foodmark foodmark--veg" /> Veg
          </button>
        )}
      </div>

      {loading && !items.length && <MenuSkeleton />}
      {error && !items.length && (
        <EmptyState icon={WifiOff} title="Could not load the menu" text={error}><Button onClick={() => reload()}>Try again</Button></EmptyState>
      )}

      {!searching && <OffersStrip />}

      {showPicks && (
        <section className="picks">
          <h2>Popular picks</h2>
          <div className="picks__row">
            {picks.map((i) => (
              <div className="pick" key={i.id} onClick={() => setOpen(i)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOpen(i)}>
                <SmartImg src={i.image} width={160} alt={i.name} className="pick__photo" />
                <div className="pick__body">
                  <div className="pick__name"><FoodMark type={i.foodType} /> {i.name}</div>
                  <strong className="pick__price">{formatCurrency(i.price)}</strong>
                </div>
                <span onClick={(e) => e.stopPropagation()}>{(i.optionGroups?.length || 0) > 0 ? <button type="button" className="add-btn add-btn--opt" onClick={() => { tap(); setOpen(i); }}>{cart.qtyOf(i.id) > 0 ? `${cart.qtyOf(i.id)} added` : 'ADD'}</button> : <AddControl qty={cart.qtyOf(i.id)} onAdd={() => { tap(); cart.add(i); }} onDec={() => cart.decrease(i.id)} />}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {grouped.map((g) => (
        <section key={g.name} data-cat={g.name} ref={(el) => { sections.current[g.name] = el; }} className="msec">
          <h2>{g.name} <span>{g.items.length}</span></h2>
          {g.items.map((i) => <MenuItemCard key={i.id} item={i} onOpen={setOpen} />)}
        </section>
      ))}

      {!loading && items.length > 0 && !grouped.length && (
        <EmptyState icon={Search} title="No dishes found" text="Try a different word, or turn off the Veg filter.">
          <Button variant="soft" onClick={() => { setQuery(''); setVegOnly(false); }}>Clear filters</Button>
        </EmptyState>
      )}
      {!loading && !error && items.length === 0 && (
        <EmptyState icon={UtensilsCrossed} title="The menu is being prepared" text="Please ask a member of staff for help." />
      )}

      <ItemSheet item={open} onClose={() => setOpen(null)} />
    </>
  );
}
