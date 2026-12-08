import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, asList, miles, money } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useSaved } from '../saved.js';
import { Banner, PageLoader, Photo } from '../components/Layout.jsx';

export default function CarDetail() {
  const { id } = useParams();
  const { isAdmin } = useAuth();
  const { has, toggle } = useSaved();
  const [car, setCar] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    loadCar(id, isAdmin)
      .then((found) => {
        if (cancelled) return;
        setCar(found);
        setStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || 'Could not load this car.');
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [id, isAdmin]);

  if (status === 'loading') return <PageLoader label="Opening the listing…" />;
  if (status === 'error') {
    return (
      <section className="page narrow">
        <Banner>{error}</Banner>
        <Link className="btn ghost" to="/">Back to the showroom</Link>
      </section>
    );
  }

  const available = car.status === 'available';

  return (
    <section className="page detail">
      <Link className="back" to="/">← Showroom</Link>
      <div className="detail-layout">
        <div>
          <div className="detail-photo">
            <Photo src={car.image_url} alt={`${car.year} ${car.brand} ${car.name}`} label={car.brand} />
          </div>
          <div className="prose">
            <h2>About this car</h2>
            <p>{car.description}</p>
            <h2>Service record</h2>
            <p>{car.service_record?.trim() ? car.service_record : 'No service notes have been added yet.'}</p>
          </div>
        </div>
        <aside className="buy-panel">
          <p className="eyebrow">{car.brand} · {car.model}</p>
          <h1>{car.name}</h1>
          <p className="price large">{money(car.price)}</p>
          <ul className="fact-list">
            <li><span>Year</span><strong>{car.year}</strong></li>
            <li><span>Mileage</span><strong>{miles(car.mileage)}</strong></li>
            <li><span>Gearbox</span><strong>{car.transmission}</strong></li>
            <li><span>Fuel</span><strong>{car.fuel_type}</strong></li>
            <li><span>Status</span><strong className={available ? 'ok' : 'sold'}>{available ? 'Available' : 'Sold'}</strong></li>
          </ul>
          <div className="stack">
            {available ? (
              <Link className="btn solid wide" to={`/cars/${car.id}/buy`}>Purchase this car</Link>
            ) : (
              <p className="note">This car has already been purchased. It stays on record for the administrator.</p>
            )}
            <button className="btn ghost wide" type="button" onClick={() => toggle(car.id)}>
              {has(car.id) ? 'Saved on this browser' : 'Save for later'}
            </button>
            {isAdmin && <Link className="btn text" to={`/admin/cars/${car.id}/edit`}>Edit listing</Link>}
          </div>
        </aside>
      </div>
    </section>
  );
}

export async function loadCar(id, isAdmin) {
  const list = asList(await api('/api/cars/'));
  const found = list.find((car) => String(car.id) === String(id));
  if (found) return found;
  if (isAdmin) return api(`/api/cars/admin/cars/${id}/`);
  const error = new Error('This car is no longer in the showroom.');
  error.status = 404;
  throw error;
}
