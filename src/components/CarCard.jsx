import { Link } from 'react-router-dom';
import { miles, money } from '../api.js';
import { Photo } from './Layout.jsx';

export default function CarCard({ car, saved, onToggleSave }) {
  return (
    <article className="car-card">
      <button
        className={`save-btn ${saved ? 'on' : ''}`}
        type="button"
        aria-pressed={saved}
        aria-label={saved ? `Remove ${car.name} from saved` : `Save ${car.name}`}
        onClick={() => onToggleSave(car.id)}
      >
        <Heart filled={saved} />
      </button>
      <Link to={`/cars/${car.id}`} className="car-link">
        <div className="car-photo">
          <Photo src={car.image_url} alt="" label={car.brand} />
          <span className="year-pill">{car.year}</span>
        </div>
        <div className="car-copy">
          <p className="eyebrow">{car.brand}</p>
          <h3>{car.name}</h3>
          <p className="muted model-line">{car.model}</p>
          <p className="price">{money(car.price)}</p>
          <ul className="spec-row">
            <li>{miles(car.mileage)}</li>
            <li>{car.transmission}</li>
            <li>{car.fuel_type}</li>
          </ul>
        </div>
      </Link>
    </article>
  );
}

function Heart({ filled }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 19.4 4.8 12.6A4.4 4.4 0 0 1 12 6.6a4.4 4.4 0 0 1 7.2 6L12 19.4z"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.7"
      />
    </svg>
  );
}
