import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, asList } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useSaved } from '../saved.js';
import CarCard from '../components/CarCard.jsx';
import { Banner, PageLoader } from '../components/Layout.jsx';

export default function Showroom() {
  const { user } = useAuth();
  const { saved, toggle, has } = useSaved();
  const [params, setParams] = useSearchParams();
  const [cars, setCars] = useState([]);
  const [status, setStatus] = useState(user ? 'loading' : 'idle');
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [brand, setBrand] = useState('All');
  const [fuel, setFuel] = useState('All');
  const [gear, setGear] = useState('All');
  const [sort, setSort] = useState('newest');
  const [priceCap, setPriceCap] = useState(0);

  const savedOnly = params.get('saved') === '1';

  useEffect(() => {
    if (!user) {
      setStatus('idle');
      setCars([]);
      return;
    }
    let cancelled = false;
    setStatus('loading');
    setError('');
    api('/api/cars/')
      .then((data) => {
        if (cancelled) return;
        const list = asList(data);
        setCars(list);
        const top = list.reduce((max, car) => Math.max(max, Number(car.price) || 0), 0);
        setPriceCap(top || 0);
        setStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || 'Could not load cars.');
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const ceiling = useMemo(
    () => cars.reduce((max, car) => Math.max(max, Number(car.price) || 0), 0),
    [cars],
  );

  const brands = useMemo(() => unique(cars.map((car) => car.brand)), [cars]);
  const fuels = useMemo(() => unique(cars.map((car) => car.fuel_type)), [cars]);
  const gears = useMemo(() => unique(cars.map((car) => car.transmission)), [cars]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = cars.filter((car) => {
      if (savedOnly && !saved.includes(String(car.id))) return false;
      if (brand !== 'All' && car.brand !== brand) return false;
      if (fuel !== 'All' && car.fuel_type !== fuel) return false;
      if (gear !== 'All' && car.transmission !== gear) return false;
      if (priceCap && Number(car.price) > priceCap) return false;
      if (!needle) return true;
      const haystack = `${car.name} ${car.brand} ${car.model} ${car.year} ${car.fuel_type}`.toLowerCase();
      return haystack.includes(needle);
    });
    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sort === 'price-asc') return Number(a.price) - Number(b.price);
      if (sort === 'price-desc') return Number(b.price) - Number(a.price);
      if (sort === 'miles') return Number(a.mileage) - Number(b.mileage);
      if (sort === 'year') return Number(b.year) - Number(a.year);
      return new Date(b.created_at) - new Date(a.created_at);
    });
    return sorted;
  }, [cars, query, brand, fuel, gear, sort, priceCap, savedOnly, saved]);

  function clearFilters() {
    setQuery('');
    setBrand('All');
    setFuel('All');
    setGear('All');
    setSort('newest');
    setPriceCap(ceiling);
    if (savedOnly) setParams({});
  }

  if (!user) return <Welcome />;

  return (
    <section className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">The showroom</p>
          <h1>{savedOnly ? 'Saved cars' : 'Cars ready to drive'}</h1>
          <p className="lede">
            Every listing here is still available. Open a car for its service notes, then send a purchase request with your details.
          </p>
        </div>
        <p className="count-badge">
          <strong>{status === 'ready' ? visible.length : '—'}</strong>
          <span>{visible.length === 1 ? 'car' : 'cars'}</span>
        </p>
      </div>

      <form className="filters" onSubmit={(event) => event.preventDefault()}>
        <label className="search">
          <span className="sr">Search cars</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, brand, or model"
          />
        </label>
        <Select label="Brand" value={brand} onChange={setBrand} options={['All', ...brands]} />
        <Select label="Fuel" value={fuel} onChange={setFuel} options={['All', ...fuels]} />
        <Select label="Gearbox" value={gear} onChange={setGear} options={['All', ...gears]} />
        <Select
          label="Sort"
          value={sort}
          onChange={setSort}
          options={[
            ['newest', 'Newest'],
            ['price-asc', 'Price: low'],
            ['price-desc', 'Price: high'],
            ['miles', 'Lowest miles'],
            ['year', 'Newest year'],
          ]}
        />
        <label className="range">
          <span>Up to {priceCap ? `$${Math.round(priceCap).toLocaleString('en-US')}` : 'any price'}</span>
          <input
            type="range"
            min="0"
            max={ceiling || 1}
            step="500"
            value={priceCap || 0}
            disabled={!ceiling}
            onChange={(event) => setPriceCap(Number(event.target.value))}
          />
        </label>
        <button
          className={`btn ${savedOnly ? 'solid' : 'ghost'}`}
          type="button"
          onClick={() => setParams(savedOnly ? {} : { saved: '1' })}
        >
          Saved ({saved.length})
        </button>
        <button className="btn text" type="button" onClick={clearFilters}>Reset</button>
      </form>

      {status === 'loading' && <PageLoader />}
      {status === 'error' && <Banner>{error}</Banner>}
      {status === 'ready' && visible.length === 0 && (
        <div className="empty">
          <h2>{savedOnly ? 'Nothing saved yet' : 'No cars match'}</h2>
          <p>
            {savedOnly
              ? 'Tap the heart on a listing to keep it here on this browser.'
              : 'Try a wider price range or clear the filters.'}
          </p>
          <button className="btn solid" type="button" onClick={clearFilters}>Show every car</button>
        </div>
      )}
      {status === 'ready' && visible.length > 0 && (
        <div className="grid">
          {visible.map((car) => (
            <CarCard key={car.id} car={car} saved={has(car.id)} onToggleSave={toggle} />
          ))}
        </div>
      )}
    </section>
  );
}

function Welcome() {
  return (
    <section className="welcome">
      <div className="welcome-copy">
        <p className="eyebrow">A quieter way to buy used</p>
        <h1>Cars with a service history, priced in the open.</h1>
        <p className="lede">
          Sign in to browse what is actually on the lot. When you find one, leave your details and Marlow records the purchase — no payment gateway, no surprises.
        </p>
        <div className="row">
          <Link className="btn solid" to="/register">Create an account</Link>
          <Link className="btn ghost" to="/login">I already have one</Link>
        </div>
      </div>
      <ol className="steps">
        <li>
          <span>01</span>
          <h2>Look through the lot</h2>
          <p>Filter by brand, fuel, gearbox, and what you want to spend.</p>
        </li>
        <li>
          <span>02</span>
          <h2>Read the notes</h2>
          <p>Mileage, service record, and a plain description sit on every car.</p>
        </li>
        <li>
          <span>03</span>
          <h2>Send a purchase</h2>
          <p>Your name and address are stored with the order, and the car is marked sold.</p>
        </li>
      </ol>
    </section>
  );
}

function unique(values) {
  return [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

function Select({ label, value, onChange, options }) {
  return (
    <label className="select">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => {
          const [optionValue, optionLabel] = Array.isArray(option) ? option : [option, option];
          return <option key={optionValue} value={optionValue}>{optionLabel}</option>;
        })}
      </select>
    </label>
  );
}
