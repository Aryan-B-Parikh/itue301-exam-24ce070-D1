import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, customer, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link
          to={token ? (role === 'agent' ? '/agent' : '/my-parcels') : '/'}
          className="brand"
        >
          <span className="brand-mark">SP</span>
          <span className="brand-text">SwiftParcel</span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          {token ? (
            role === 'agent' ? (
              <Link to="/agent" className={isActive('/agent')}>
                Agent Panel
              </Link>
            ) : (
              <>
                <Link to="/book" className={isActive('/book')}>
                  Book Parcel
                </Link>
                <Link to="/my-parcels" className={isActive('/my-parcels')}>
                  My Parcels
                </Link>
              </>
            )
          ) : (
            <Link to="/" className={isActive('/')}>
              Sign In
            </Link>
          )}
        </nav>

        {token && (
          <div className="nav-user">
            <span className="user-badge">
              {customer?.name || customer?.email || 'Account'}
              {role && <span className="role-chip">{role}</span>}
            </span>
            <button type="button" className="btn btn-ghost" onClick={handleLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
