import { useEffect, useState } from 'react';
import { api, imageFileError } from '../api.js';
import { Avatar, Banner, PageLoader } from '../components/Layout.jsx';

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ phone: '', address: '' });
  const [pictureFile, setPictureFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [removePicture, setRemovePicture] = useState(false);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api('/api/users/profile/')
      .then((data) => {
        if (cancelled) return;
        setProfile(data);
        setForm({
          phone: data.phone || '',
          address: data.address || '',
        });
        setPreview(data.profile_picture || '');
        setStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || 'Could not load your profile.');
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!preview?.startsWith('blob:')) return undefined;
    const url = preview;
    return () => URL.revokeObjectURL(url);
  }, [preview]);

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function choosePicture(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const message = imageFileError(file);
    if (message) {
      setError(message);
      event.target.value = '';
      return;
    }
    setError('');
    setPictureFile(file);
    setPreview(URL.createObjectURL(file));
    setRemovePicture(false);
  }

  function clearPicture() {
    setPictureFile(null);
    setPreview('');
    setRemovePicture(true);
    setError('');
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');

    const payload = new FormData();
    payload.append('phone', form.phone.trim());
    payload.append('address', form.address.trim());
    if (pictureFile) payload.append('profile_picture', pictureFile);
    if (removePicture && !pictureFile) payload.append('remove_profile_picture', 'true');

    try {
      const data = await api('/api/users/profile/', {
        method: 'PATCH',
        body: payload,
      });
      setProfile(data);
      setPreview(data.profile_picture || '');
      setPictureFile(null);
      setRemovePicture(false);
      setNotice('Profile saved.');
      window.dispatchEvent(new Event('profile'));
    } catch (err) {
      setError(err.message || 'Could not save your profile.');
    } finally {
      setBusy(false);
    }
  }

  if (status === 'loading') return <PageLoader label="Loading your profile…" />;
  if (status === 'error') return <section className="page narrow"><Banner>{error}</Banner></section>;

  return (
    <section className="page auth">
      <form className="card form" onSubmit={submit}>
        <p className="eyebrow">{profile.role === 'admin' ? 'Administrator' : 'Buyer'}</p>
        <div className="profile-head">
          <Avatar src={preview} name={profile.username} large />
          <div>
            <h1>{profile.username}</h1>
            <p className="lede">{profile.email || 'No email on this account.'}</p>
          </div>
        </div>
        <Banner tone="ok">{notice}</Banner>
        <Banner>{error}</Banner>
        <label>
          Phone
          <input name="phone" value={form.phone} onChange={update} maxLength={15} />
        </label>
        <label>
          Address
          <textarea name="address" value={form.address} onChange={update} rows={3} />
        </label>
        <label>
          Profile picture
          <span className="optional">JPG, JPEG, PNG, or WEBP. Maximum 5 MB.</span>
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={choosePicture}
          />
        </label>
        {preview ? (
          <button className="btn ghost" type="button" disabled={busy} onClick={clearPicture}>
            Remove picture
          </button>
        ) : (
          <p className="muted">No profile picture yet. A letter stands in until you add one.</p>
        )}
        <button className="btn solid" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
      </form>
    </section>
  );
}
