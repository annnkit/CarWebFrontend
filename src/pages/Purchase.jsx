import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api, miles, money, when } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Banner, PageLoader, Photo } from '../components/Layout.jsx';
import { loadCar } from './CarDetail.jsx';

const LAST_ORDER = 'marlow-last-order';

export default function Purchase() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [car, setCar] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    address: '',
    notes: '',
  });

  useEffect(() => {
    let cancelled = false;
    loadCar(id, isAdmin)
      .then(async (found) => {
        if (cancelled) return;
        setCar(found);
        try {
          const profile = await api('/api/users/profile/');
          if (cancelled) return;
          setForm((current) => ({
            ...current,
            full_name: current.full_name || user.username,
            email: current.email || profile.email || '',
            phone: current.phone || profile.phone || '',
            address: current.address || profile.address || '',
          }));
        } catch {
          if (!cancelled) {
            setForm((current) => ({ ...current, full_name: current.full_name || user.username }));
          }
        }
        setStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || 'Could not open the purchase form.');
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [id, isAdmin, user.username]);

  function update(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await api('/api/orders/buy/', {
        method: 'POST',
        body: {
          car: Number(car.id),
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          address: form.address.trim(),
          notes: form.notes.trim(),
        },
      });
      const payload = { car, order: data.order, message: data.message };
      sessionStorage.setItem(LAST_ORDER, JSON.stringify(payload));
      navigate('/purchase/success', { state: payload });
    } catch (err) {
      setError(err.message || 'The purchase could not be recorded.');
    } finally {
      setSubmitting(false);
    }
  }

  if (status === 'loading') return <PageLoader label="Preparing the purchase form…" />;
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
    <section className="page purchase">
      <Link className="back" to={`/cars/${car.id}`}>← {car.name}</Link>
      <div className="split">
        <form className="card form" onSubmit={submit}>
          <p className="eyebrow">Purchase request</p>
          <h1>Tell us where to reach you</h1>
          <p className="lede">Submitting this form records the sale and marks the car sold. Nothing is charged online.</p>
          <Banner>{error}</Banner>
          <label>
            Full name
            <input name="full_name" value={form.full_name} onChange={update} required maxLength={150} />
          </label>
          <label>
            Email
            <input name="email" type="email" value={form.email} onChange={update} required />
          </label>
          <label>
            Phone
            <input name="phone" value={form.phone} onChange={update} required maxLength={15} placeholder="Up to 15 characters" />
          </label>
          <label>
            Address
            <textarea name="address" value={form.address} onChange={update} required rows={3} />
          </label>
          <label>
            Notes <span className="optional">optional</span>
            <textarea name="notes" value={form.notes} onChange={update} rows={3} placeholder="Pickup timing, questions, anything the desk should know" />
          </label>
          <button className="btn solid" type="submit" disabled={!available || submitting}>
            {submitting ? 'Recording purchase…' : available ? 'Confirm purchase' : 'Already sold'}
          </button>
        </form>
        <aside className="card summary">
          <div className="summary-photo">
            <Photo src={car.image_url} alt="" label={car.brand} />
          </div>
          <p className="eyebrow">{car.year} {car.brand}</p>
          <h2>{car.name}</h2>
          <p className="price">{money(car.price)}</p>
          <ul className="spec-row">
            <li>{miles(car.mileage)}</li>
            <li>{car.transmission}</li>
            <li>{car.fuel_type}</li>
          </ul>
          <p className="muted">{car.model}</p>
        </aside>
      </div>
    </section>
  );
}

export function PurchaseSuccess() {
  const location = useLocation();
  const stored = location.state?.order ? location.state : readLastOrder();
  if (!stored?.order) {
    return (
      <section className="page narrow">
        <h1>No recent purchase</h1>
        <p className="lede">When a purchase goes through, the confirmation stays on this page.</p>
        <Link className="btn solid" to="/">Back to the showroom</Link>
      </section>
    );
  }

  const { order, car, message } = stored;
  return (
    <section className="page narrow">
      <p className="eyebrow">Recorded</p>
      <h1>{message || 'The car is yours on paper.'}</h1>
      {car ? (
        <div className="summary-photo receipt-photo">
          <Photo src={car.image_url} alt="" label={car.brand} />
        </div>
      ) : null}
      <div className="card receipt">
        <p><span>Order</span><strong>#{order.id}</strong></p>
        <p><span>Car</span><strong>{car?.name || `Car ${order.car}`}</strong></p>
        <p><span>Buyer</span><strong>{order.full_name}</strong></p>
        <p><span>Email</span><strong>{order.email}</strong></p>
        <p><span>Phone</span><strong>{order.phone}</strong></p>
        <p><span>Address</span><strong>{order.address}</strong></p>
        <p><span>When</span><strong>{when(order.purchase_date)}</strong></p>
        <p><span>Status</span><strong>{order.status}</strong></p>
        {order.notes ? <p><span>Notes</span><strong>{order.notes}</strong></p> : null}
      </div>
      <Link className="btn solid" to="/">See what is still available</Link>
    </section>
  );
}

function readLastOrder() {
  try {
    return JSON.parse(sessionStorage.getItem(LAST_ORDER) || 'null');
  } catch {
    return null;
  }
}
