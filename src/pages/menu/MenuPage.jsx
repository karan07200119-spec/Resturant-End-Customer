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
import Price from '../../components/Price';
import ItemSheet from './ItemSheet';

export default function MenuPage() {
  const { session } = useSession();
  const { items, categories, loading, error, reload } = useMenu();
  const cart = useCart();
  const [query, setQuery] = useState('');
  const q = useDebounce(query, 200).trim().toLowerCase();
  const [vegOnly, setVegOnly] = useState(false);
  const [open, setOpen] = useState(null);
  const [cat, setCat] = useState('');   // '' = All; a name shows only that category
  const chips = useRef({});
  const [switching, setSwitching] = useState(false);
  const timer = useRef(null);
  const pickCat = (name) => {
    if (name === cat) return;
    setCat(name);
    setSwitching(true);
    window.scrollTo({ top: 0 });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSwitching(false), 350);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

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
  const chipNames = useMemo(() => (categories.length ? categories : [...new Set(items.map((i) => i.category))]).filter((n) => items.some((i) => i.category === n)), [items, categories]);
  const shown = cat && !q && !vegOnly ? grouped.filter((g) => g.name === cat) : grouped;
  const picks = useMemo(() => items.filter((i) => i.bestSeller || i.chefsChoice).slice(0, 10), [items]);
  const showPicks = !q && !vegOnly && !cat && picks.length > 0;
  const searching = !!q || vegOnly;
  const filtered = !searching && !!cat;

  // if the chosen category disappears (menu reloaded), go back to All
  useEffect(() => { if (cat && !chipNames.includes(cat)) setCat(''); }, [chipNames, cat]);
  useEffect(() => { chips.current[cat || '__all']?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }, [cat]);

  return (
    <>
      <header className="mhero">
        <div className="mhero__row">
          <div className="mhero__logo">{restaurant.logo ? <SmartImg src={restaurant.logo} width={120} alt="" /> : <span>{restaurant.name.slice(0, 1)}</span>}</div>
          <div className="mhero__title"><h1>{restaurant.name}</h1><p><MapPin size={13} /> {[outletInfo.name !== restaurant.name && outletInfo.name, outletInfo.address || outletInfo.city].filter(Boolean).join(' · ') || outletInfo.name}</p></div>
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
          {!searching && chipNames.length > 1 && (
            <button type="button" ref={(el) => { chips.current.__all = el; }} className={`catchip ${!cat ? 'is-active' : ''}`} onClick={() => pickCat('')}>All</button>
          )}
          {!searching && chipNames.length > 1 && chipNames.map((name) => (
            <button key={name} type="button" ref={(el) => { chips.current[name] = el; }} className={`catchip ${cat === name ? 'is-active' : ''}`} onClick={() => pickCat(name)}>{name}</button>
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

      {switching && <div className="menu-loader" role="status" aria-label="Loading dishes"><i /></div>}

      {!switching && !searching && !filtered && <OffersStrip />}

      {!switching && showPicks && (
        <section className="picks">
          <h2>Popular picks</h2>
          <div className="picks__row">
            {picks.map((i) => (
              <div className="pick" key={i.id} onClick={() => setOpen(i)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOpen(i)}>
                <SmartImg src={i.image} width={160} alt={i.name} className="pick__photo" />
                <div className="pick__body">
                  <div className="pick__name"><FoodMark type={i.foodType} /> {i.name}</div>
                  <strong className="pick__price"><Price item={i} /></strong>
                </div>
                <span onClick={(e) => e.stopPropagation()}>{(i.optionGroups?.length || 0) > 0 ? <button type="button" className="add-btn add-btn--opt" onClick={() => { tap(); setOpen(i); }}>{cart.qtyOf(i.id) > 0 ? `${cart.qtyOf(i.id)} added` : 'ADD'}</button> : <AddControl qty={cart.qtyOf(i.id)} onAdd={() => { tap(); cart.add(i); }} onDec={() => cart.decrease(i.id)} />}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {!switching && shown.map((g) => (
        <section key={g.name} className="msec">
          <h2><span className="msec__bar" />{g.name} <span>{g.items.length} {g.items.length === 1 ? 'dish' : 'dishes'}</span></h2>
          <div className="mlist">{g.items.map((i) => <MenuItemCard key={i.id} item={i} onOpen={setOpen} />)}</div>
        </section>
      ))}

      {!switching && !loading && items.length > 0 && !shown.length && (
        <EmptyState icon={Search} title="No dishes found" text="Try a different word, or turn off the Veg filter.">
          <Button variant="soft" onClick={() => { setQuery(''); setVegOnly(false); setCat(''); }}>Clear filters</Button>
        </EmptyState>
      )}
      {!loading && !error && items.length === 0 && (
        <EmptyState icon={UtensilsCrossed} title="The menu is being prepared" text="Please ask a member of staff for help." />
      )}

      <ItemSheet item={open} onClose={() => setOpen(null)} />
    </>
  );
}
