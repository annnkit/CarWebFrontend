import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, asList, imageFileError, miles, money, when } from '../api.js';
import { Banner, PageLoader, Photo, Thumb } from '../components/Layout.jsx';

const EMPTY = {
  name: '',
  brand: '',
  model: '',
  year: '',
  price: '',
  mileage: '',
  transmission: 'Automatic',
  fuel_type: 'Petrol',
  description: '',
  service_record: '',
  image_url: '',
};

export function AdminInventory() {
  const [cars, setCars] = useState([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    api('/api/cars/admin/cars/')
      .then((data) => {
        if (cancelled) return;
        setCars(asList(data));
        setStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || 'Could not load inventory.');
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return cars;
    return cars.filter((car) => `${car.name} ${car.brand} ${car.model} ${car.year} ${car.status}`.toLowerCase().includes(needle));
  }, [cars, query]);

  return (
    <section className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Administrator</p>
          <h1>Inventory</h1>
          <p className="lede">Add a listing or update one already on the lot. Sold cars stay here until you restore them.</p>
        </div>
        <Link className="btn solid" to="/admin/cars/new">Add a car</Link>
      </div>
      <label className="search solo">
        <span className="sr">Search inventory</span>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search the inventory" />
      </label>
      {status === 'loading' && <PageLoader label="Loading inventory…" />}
      {status === 'error' && <Banner>{error}</Banner>}
      {status === 'ready' && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Photo</th>
                <th>Car</th>
                <th>Year</th>
                <th>Price</th>
                <th>Mileage</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 && (
                <tr>
                  <td colSpan="7">No cars match that search.</td>
                </tr>
              )}
              {visible.map((car) => (
                <tr key={car.id}>
                  <td><Thumb src={car.image_url} label={car.brand} /></td>
                  <td>
                    <strong>{car.name}</strong>
                    <span className="muted">{car.brand} {car.model}</span>
                  </td>
                  <td>{car.year}</td>
                  <td>{money(car.price)}</td>
                  <td>{miles(car.mileage)}</td>
                  <td><span className={`pill ${car.status}`}>{car.status}</span></td>
                  <td className="actions">
                    <Link to={`/cars/${car.id}`}>View</Link>
                    <Link to={`/admin/cars/${car.id}/edit`}>Edit</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function CarForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(id);
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState(editing ? 'loading' : 'ready');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [removeImage, setRemoveImage] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    api(`/api/cars/admin/cars/${id}/`)
      .then((car) => {
        if (cancelled) return;
        setForm({
          name: car.name || '',
          brand: car.brand || '',
          model: car.model || '',
          year: String(car.year ?? ''),
          price: String(car.price ?? ''),
          mileage: String(car.mileage ?? ''),
          transmission: car.transmission || 'Automatic',
          fuel_type: car.fuel_type || 'Petrol',
          description: car.description || '',
          service_record: car.service_record || '',
          image_url: car.image_url || '',
        });
        setImagePreview(car.image_url || '');
        setImageFile(null);
        setRemoveImage(false);

        setStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || 'Could not load this listing.');
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!imagePreview?.startsWith('blob:')) return undefined;
    const url = imagePreview;
    return () => URL.revokeObjectURL(url);
  }, [imagePreview]);

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const message = imageFileError(file);
    if (message) {
      setError(message);
      event.target.value = '';
      return;
    }
    setError('');
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setRemoveImage(false);
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');

    const payload = new FormData();

    payload.append('name', form.name.trim());
    payload.append('brand', form.brand.trim());
    payload.append('model', form.model.trim());
    payload.append('year', form.year);
    payload.append('price', form.price);
    payload.append('mileage', form.mileage);
    payload.append('transmission', form.transmission.trim());
    payload.append('fuel_type', form.fuel_type.trim());
    payload.append('description', form.description.trim());
    payload.append('service_record', form.service_record.trim());

    if (imageFile) {
      payload.append('image_url', imageFile);
    }

    if (removeImage && !imageFile) {
      payload.append('remove_image', 'true');
    }

    try {
      if (editing) {
        await api(`/api/cars/admin/cars/${id}/`, {
          method: 'PATCH',
          body: payload,
        });
      } else {
        await api('/api/cars/admin/cars/', {
          method: 'POST',
          body: payload,
        });
      }

      navigate('/admin');
    } catch (err) {
      setError(err.message || 'Could not save the listing.');
    } finally {
      setBusy(false);
    }
  }

  if (status === 'loading') return <PageLoader label="Loading the listing…" />;
  if (status === 'error') return <section className="page narrow"><Banner>{error}</Banner></section>;

  return (
    <section className="page auth">
      <form className="card form wide-form" onSubmit={submit}>
        <p className="eyebrow">{editing ? 'Update listing' : 'New listing'}</p>
        <h1>{editing ? 'Edit car' : 'Add a car'}</h1>
        <Banner>{error}</Banner>
        <div className="form-grid">
          <label>Name<input name="name" value={form.name} onChange={update} required maxLength={100} /></label>
          <label>Brand<input name="brand" value={form.brand} onChange={update} required maxLength={100} /></label>
          <label>Model<input name="model" value={form.model} onChange={update} required maxLength={100} /></label>
          <label>Year<input name="year" type="number" min="1950" max="2100" value={form.year} onChange={update} required /></label>
          <label>Price<input name="price" type="number" min="0" step="0.01" value={form.price} onChange={update} required /></label>
          <label>Mileage<input name="mileage" type="number" min="0" value={form.mileage} onChange={update} required /></label>
          <label>
            Transmission
            <input name="transmission" value={form.transmission} onChange={update} required list="gears" maxLength={100} />
          </label>
          <label>
            Fuel
            <input name="fuel_type" value={form.fuel_type} onChange={update} required list="fuels" maxLength={100} />
          </label>
        </div>
        <datalist id="gears">
          <option value="Automatic" />
          <option value="Manual" />
          <option value="CVT" />
        </datalist>
        <datalist id="fuels">
          <option value="Petrol" />
          <option value="Diesel" />
          <option value="Hybrid" />
          <option value="Electric" />
        </datalist>
        <label>
          Description
          <textarea name="description" value={form.description} onChange={update} required rows={4} />
        </label>
        <label>
          Service record <span className="optional">optional</span>
          <textarea name="service_record" value={form.service_record} onChange={update} rows={3} />
        </label>
        <div className="car-image-upload">
          <label>
            Car image
            <span className="optional">
              Optional · JPG, PNG or WEBP · Maximum 5 MB
            </span>

            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
            />
          </label>

          {imagePreview && (
            <div className="car-image-preview">
              <img src={imagePreview} alt="Car preview" />

              <button
                type="button"
                className="btn ghost"
                disabled={busy}
                onClick={() => {
                  setImageFile(null);
                  setImagePreview('');
                  setRemoveImage(true);
                }}
              >
                Remove image
              </button>
            </div>
          )}
        </div>
        <div className="row">
          <button className="btn solid" type="submit" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Publish listing'}</button>
          <Link className="btn ghost" to="/admin">Cancel</Link>
        </div>
      </form>
    </section>
  );
}

export function SoldCars() {
  const [cars, setCars] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pendingId, setPendingId] = useState(null);

  function load() {
    setStatus('loading');
    setError('');
    return api('/api/orders/admin/sold')
      .then((data) => {
        setCars(asList(data));
        setStatus('ready');
      })
      .catch((err) => {
        setError(err.message || 'Could not load sold cars.');
        setStatus('error');
      });
  }

  useEffect(() => {
    let cancelled = false;
    api('/api/orders/admin/sold')
      .then((data) => {
        if (cancelled) return;
        setCars(asList(data));
        setStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || 'Could not load sold cars.');
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function restore(car) {
    const confirmed = window.confirm(`Return ${car.name} to the showroom? Earlier orders stay on record.`);
    if (!confirmed) return;
    setPendingId(car.id);
    setError('');
    setNotice('');
    try {
      await api(`/api/cars/admin/cars/${car.id}/restore/`, { method: 'POST' });
      setCars((current) => current.filter((item) => item.id !== car.id));
      setNotice(`${car.name} is available again.`);
    } catch (err) {
      setError(err.message || 'Could not restore this car.');
    } finally {
      setPendingId(null);
    }
  }

  return (
    <section className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Administrator</p>
          <h1>Sold cars</h1>
          <p className="lede">Buyer details stay with the order. Restoring a car puts it back on sale without deleting that history.</p>
        </div>
        <button className="btn ghost" type="button" onClick={load}>Refresh</button>
      </div>
      <Banner tone="ok">{notice}</Banner>
      <Banner>{error}</Banner>
      {status === 'loading' && <PageLoader label="Loading sold cars…" />}
      {status === 'ready' && cars.length === 0 && (
        <div className="empty">
          <h2>No sold cars</h2>
          <p>When a buyer confirms a purchase, the car and their details show up here.</p>
        </div>
      )}
      {status === 'ready' && cars.length > 0 && (
        <div className="sold-list">
          {cars.map((car) => {
            const order = car.current_order;
            return (
              <article className="card sold-card" key={car.id}>
                <div className="sold-photo">
                  <Photo src={car.image_url} alt="" label={car.brand} />
                </div>
                <div>
                  <p className="eyebrow">{car.year} {car.brand}</p>
                  <h2>{car.name}</h2>
                  <p className="price">{money(car.price)}</p>
                  <p className="muted">{car.model} · {miles(car.mileage)} · {car.fuel_type}</p>
                </div>
                <div className="buyer">
                  {order ? (
                    <>
                      <p><span>Buyer</span><strong>{order.full_name}</strong></p>
                      <p><span>Email</span><strong>{order.email}</strong></p>
                      <p><span>Phone</span><strong>{order.phone}</strong></p>
                      <p><span>Address</span><strong>{order.address}</strong></p>
                      <p><span>Purchased</span><strong>{when(order.purchase_date)}</strong></p>
                      {order.notes ? <p><span>Notes</span><strong>{order.notes}</strong></p> : null}
                    </>
                  ) : (
                    <p className="muted">No purchase record is attached to this car.</p>
                  )}
                </div>
                <button className="btn solid" type="button" disabled={pendingId === car.id} onClick={() => restore(car)}>
                  {pendingId === car.id ? 'Restoring…' : 'Restore to showroom'}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
