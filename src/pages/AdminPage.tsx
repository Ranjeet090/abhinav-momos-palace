import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  UserRoundPlus,
  CheckCircle2,
  Eye,
  EyeOff,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  MessageSquareText,
  Pencil,
  Plus,
  QrCode,
  Settings,
  Star,
  Trash2,
  UtensilsCrossed,
  XCircle,
} from 'lucide-react';
import type { Category, MenuItem, RestaurantSettings } from '../types/menu';
import { formatRupees, slugify } from '../lib/format';
import { BrandMark } from '../components/BrandMark';
import { MenuItemModal } from '../components/admin/MenuItemModal';
import { QrCodeStudio } from '../components/admin/QrCodeStudio';
import {
  createCategory,
  createMenuItem,
  deleteCategory,
  deleteMenuItem,
  updateCategory,
  updateMenuItem,
  upsertRestaurantSettings,
} from '../services/menuService';

type AdminTab = 'dashboard' | 'items' | 'categories' | 'settings' | 'qr' | 'password' | 'admins' | 'feedback';

interface AdminAccount {
  id: number;
  email: string;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
}

interface CustomerFeedback {
  id: number;
  rating: number;
  customer_name: string | null;
  message: string;
  created_at: string;
}

interface AdminPageProps {
  categories: Category[];
  items: MenuItem[];
  settings: RestaurantSettings;
  onRefreshMenu: () => Promise<void>;
  onBackHome: () => void;
}

async function apiRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options?.body ? { 'Content-Type': 'application/json' } : {}),
      ...options?.headers,
    },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error || 'Request failed.');
  return data as T;
}

export function AdminPage({
  categories,
  items,
  settings,
  onRefreshMenu,
  onBackHome,
}: AdminPageProps) {
  const [authenticated, setAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [currentAdminEmail, setCurrentAdminEmail] = useState('');
  const [currentAdminIsPrimary, setCurrentAdminIsPrimary] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [catName, setCatName] = useState('');
  const [catGroup, setCatGroup] = useState<Category['filter_group']>('momos');
  const [catDescription, setCatDescription] = useState('');
  const [catImage, setCatImage] = useState('');
  const [catEnabled, setCatEnabled] = useState(true);
  const [catOrder, setCatOrder] = useState(String(categories.length + 1));
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catSaving, setCatSaving] = useState(false);

  const [formSettings, setFormSettings] = useState<RestaurantSettings>(settings);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [adminAccounts, setAdminAccounts] = useState<AdminAccount[]>([]);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [confirmAdminPassword, setConfirmAdminPassword] = useState('');
  const [adminSaving, setAdminSaving] = useState(false);
  const [feedback, setFeedback] = useState<CustomerFeedback[]>([]);
  const [feedbackLoading, setFeedbackLoading] = useState(false);

  useEffect(() => setFormSettings(settings), [settings]);

  useEffect(() => {
    fetch('/api/admin/me')
      .then(async (response) => {
        if (!response.ok) {
          setAuthenticated(false);
          return;
        }
        const admin = await response.json() as { email: string; is_primary: boolean };
        setCurrentAdminEmail(admin.email);
        setCurrentAdminIsPrimary(admin.is_primary);
        setAuthenticated(true);
      })
      .finally(() => setAuthLoading(false));
  }, []);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    if (!authenticated || tab !== 'admins') return;
    apiRequest<AdminAccount[]>('/api/admin/accounts')
      .then(setAdminAccounts)
      .catch((error: unknown) =>
        showToast('err', error instanceof Error ? error.message : 'Could not load admin accounts.')
      );
  }, [authenticated, tab]);

  useEffect(() => {
    if (!authenticated || tab !== 'feedback') return;
    setFeedbackLoading(true);
    apiRequest<CustomerFeedback[]>('/api/admin/feedback')
      .then(setFeedback)
      .catch((error: unknown) =>
        showToast('err', error instanceof Error ? error.message : 'Could not load feedback.')
      )
      .finally(() => setFeedbackLoading(false));
  }, [authenticated, tab]);

  const loginSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      const loggedIn = await apiRequest<{ email: string; is_primary: boolean }>('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, remember: rememberMe }),
      });
      setCurrentAdminEmail(loggedIn.email);
      setCurrentAdminIsPrimary(loggedIn.is_primary);
      setAuthenticated(true);
      await onRefreshMenu();
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : 'Login failed.');
    } finally {
      setLoggingIn(false);
      setPassword('');
    }
  };

  const handleLogout = async () => {
    await apiRequest('/api/admin/logout', { method: 'POST', body: '{}' }).catch(() => undefined);
    setAuthenticated(false);
  };

  const handleSaveItem = async (payload: Omit<MenuItem, 'id'>, editingId?: string) => {
    if (editingId) {
      await updateMenuItem(editingId, payload);
      showToast('ok', `Updated "${payload.name}".`);
    } else {
      await createMenuItem(payload);
      showToast('ok', `Added "${payload.name}".`);
    }
    await onRefreshMenu();
  };

  const handleToggleAvailability = async (item: MenuItem) => {
    setBusyId(item.id);
    try {
      await updateMenuItem(item.id, { is_available: !item.is_available });
      await onRefreshMenu();
      showToast('ok', `${item.name} is now ${item.is_available ? 'unavailable' : 'available'}.`);
    } catch (error) {
      showToast('err', error instanceof Error ? error.message : 'Update failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteItem = async (item: MenuItem) => {
    if (!window.confirm(`Delete "${item.name}" permanently?`)) return;
    setBusyId(item.id);
    try {
      await deleteMenuItem(item.id);
      await onRefreshMenu();
      showToast('ok', `Deleted "${item.name}".`);
    } catch (error) {
      showToast('err', error instanceof Error ? error.message : 'Delete failed.');
    } finally {
      setBusyId(null);
    }
  };

  const resetCategory = () => {
    setEditingCatId(null);
    setCatName('');
    setCatDescription('');
    setCatImage('');
    setCatEnabled(true);
    setCatOrder(String(categories.length + 1));
  };

  const handleSaveCategory = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!catName.trim()) return;
    setCatSaving(true);
    try {
      const payload = {
        name: catName.trim(),
        slug: slugify(catName.trim()),
        filter_group: catGroup,
        description: catDescription.trim() || null,
        image_url: catImage.trim() || null,
        is_enabled: catEnabled,
        sort_order: Number(catOrder) || 1,
      };
      if (editingCatId) await updateCategory(editingCatId, payload);
      else await createCategory(payload);
      resetCategory();
      await onRefreshMenu();
      showToast('ok', 'Category saved.');
    } catch (error) {
      showToast('err', error instanceof Error ? error.message : 'Could not save category.');
    } finally {
      setCatSaving(false);
    }
  };

  const handleDeleteCategory = async (category: Category) => {
    if (!window.confirm(`Delete category "${category.name}"?`)) return;
    try {
      await deleteCategory(category.id);
      await onRefreshMenu();
      showToast('ok', 'Category deleted.');
    } catch (error) {
      showToast('err', error instanceof Error ? error.message : 'Could not delete category.');
    }
  };

  const handleSaveSettings = async (event: React.FormEvent) => {
    event.preventDefault();
    setSettingsSaving(true);
    try {
      await upsertRestaurantSettings(formSettings);
      await onRefreshMenu();
      showToast('ok', 'Restaurant settings saved.');
    } catch (error) {
      showToast('err', error instanceof Error ? error.message : 'Could not save settings.');
    } finally {
      setSettingsSaving(false);
    }
  };

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (newPassword.length < 8) return showToast('err', 'Password must be at least 8 characters.');
    if (newPassword !== confirmPassword) return showToast('err', 'Passwords do not match.');
    setPasswordSaving(true);
    try {
      await apiRequest('/api/admin/password', {
        method: 'POST',
        body: JSON.stringify({ password: newPassword }),
      });
      setNewPassword('');
      setConfirmPassword('');
      showToast('ok', 'Password changed.');
    } catch (error) {
      showToast('err', error instanceof Error ? error.message : 'Password change failed.');
    } finally {
      setPasswordSaving(false);
    }
  };

  const createAdminAccount = async (event: React.FormEvent) => {
    event.preventDefault();
    if (adminPassword.length < 8) {
      showToast('err', 'Use a password with at least 8 characters.');
      return;
    }
    if (adminPassword !== confirmAdminPassword) {
      showToast('err', 'The passwords do not match.');
      return;
    }
    setAdminSaving(true);
    try {
      const created = await apiRequest<AdminAccount>('/api/admin/accounts', {
        method: 'POST',
        body: JSON.stringify({ email: adminEmail, password: adminPassword }),
      });
      setAdminAccounts((current) => [...current, created]);
      setAdminEmail('');
      setAdminPassword('');
      setConfirmAdminPassword('');
      showToast('ok', `Admin account created for ${created.email}. Share the login details securely.`);
    } catch (error) {
      showToast('err', error instanceof Error ? error.message : 'Could not create admin account.');
    } finally {
      setAdminSaving(false);
    }
  };

  const deleteAdminAccount = async (account: AdminAccount) => {
    if (account.email === currentAdminEmail) {
      showToast('err', 'You cannot delete the admin account you are currently using.');
      return;
    }
    if (!window.confirm(`Permanently remove admin login "${account.email}"? Their audit history will be retained.`)) return;
    try {
      await apiRequest(`/api/admin/accounts/${account.id}`, { method: 'DELETE' });
      setAdminAccounts((current) => current.filter((entry) => entry.id !== account.id));
      showToast('ok', `Removed admin login ${account.email}.`);
    } catch (error) {
      showToast('err', error instanceof Error ? error.message : 'Could not remove admin account.');
    }
  };

  const Header = (
    <header className="no-print sticky top-0 z-40 border-b border-charcoal/10 bg-ivory/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <button type="button" onClick={onBackHome} className="inline-flex items-center gap-2 rounded-full border border-charcoal/10 bg-white px-3 py-2 text-xs font-bold">
          <ArrowLeft className="h-4 w-4" /> Public Menu
        </button>
        {authenticated && (
          <button type="button" onClick={handleLogout} className="inline-flex items-center gap-2 rounded-full border border-tomato/20 px-4 py-2 text-xs font-bold text-tomato">
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        )}
      </div>
    </header>
  );

  if (authLoading) {
    return <div className="flex min-h-screen items-center justify-center bg-ivory"><Loader2 className="h-8 w-8 animate-spin text-tomato" /></div>;
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-ivory">
        {Header}
        <main className="flex min-h-[calc(100vh-64px)] items-center justify-center p-4">
          <form onSubmit={loginSubmit} className="w-full max-w-md rounded-3xl border border-charcoal/10 bg-white p-8 shadow-card-hover">
            <div className="mb-6 text-center">
              <BrandMark className="mx-auto mb-3 h-12 w-12" />
              <h1 className="font-display text-2xl font-bold">Admin Sign In</h1>
            </div>
            {loginError && <div className="mb-4 rounded-xl bg-tomato-light px-4 py-3 text-xs font-bold text-tomato-dark">{loginError}</div>}
            <label className="mb-1 block text-xs font-bold uppercase text-charcoal-muted">Admin Email</label>
            <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="mb-4 w-full rounded-xl border border-charcoal/15 px-4 py-3" />
            <label className="mb-1 block text-xs font-bold uppercase text-charcoal-muted">Password</label>
            <div className="relative mb-4">
              <input type={showPassword ? 'text' : 'password'} required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-charcoal/15 px-4 py-3 pr-12" />
              <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2" aria-label="Show password">
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <label className="mb-5 flex items-center gap-2 text-xs font-semibold text-charcoal-muted">
              <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} className="accent-forest" />
              Remember me
            </label>
            <button type="submit" disabled={loggingIn} className="flex w-full items-center justify-center gap-2 rounded-full bg-tomato px-6 py-3.5 text-sm font-bold text-white disabled:opacity-60">
              {loggingIn && <Loader2 className="h-4 w-4 animate-spin" />} Sign In
            </button>
          </form>
        </main>
      </div>
    );
  }

  const filteredItems = items.filter((item) =>
    (catFilter === 'all' || item.category_id === catFilter) &&
    (!search.trim() || item.name.toLowerCase().includes(search.trim().toLowerCase()))
  );
  const catMap = new Map(categories.map((category) => [category.id, category.name]));

  const tabs: { key: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'items', label: 'Manage Menu', icon: UtensilsCrossed },
    { key: 'categories', label: 'Categories', icon: FolderKanban },
    { key: 'settings', label: 'Restaurant', icon: Settings },
    { key: 'qr', label: 'QR Code', icon: QrCode },
    { key: 'password', label: 'Password', icon: KeyRound },
    { key: 'admins', label: 'Admin Accounts', icon: UserRoundPlus },
    { key: 'feedback', label: 'Customer Feedback', icon: MessageSquareText },
  ];

  return (
    <div className="min-h-screen bg-ivory">
      {Header}
      {toast && <div className={`no-print fixed bottom-5 right-5 z-50 rounded-2xl px-4 py-3 text-xs font-bold text-white ${toast.type === 'ok' ? 'bg-forest' : 'bg-tomato'}`}>{toast.text}</div>}
      <main className="mx-auto max-w-7xl px-4 py-8">
        <div className="mb-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-tomato">{settings.restaurant_name}</p>
          <h1 className="font-display text-3xl font-bold">Menu Control Panel</h1>
        </div>
        <div className="no-print mb-6 flex gap-2 overflow-x-auto no-scrollbar">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button key={key} type="button" onClick={() => setTab(key)} className={`inline-flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold ${tab === key ? 'bg-forest text-white' : 'border border-charcoal/10 bg-white text-charcoal'}`}>
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>

        {tab === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                ['Total Items', items.length],
                ['Categories', categories.length],
                ['Available', items.filter((item) => item.is_available).length],
                ['Unavailable', items.filter((item) => !item.is_available).length],
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-3xl border border-charcoal/10 bg-white p-5 shadow-card">
                  <p className="text-xs font-bold uppercase text-charcoal-muted">{label}</p>
                  <p className="mt-2 font-display text-4xl font-bold">{value}</p>
                </div>
              ))}
            </div>
            <div className="rounded-3xl border border-charcoal/10 bg-white p-6">
              <h2 className="font-display text-xl font-bold">Quick Actions</h2>
              <div className="mt-4 flex flex-wrap gap-3">
                <button type="button" onClick={() => setTab('items')} className="rounded-full bg-forest px-5 py-3 text-sm font-bold text-white">Manage Menu</button>
                <button type="button" onClick={() => { setEditingItem(null); setModalOpen(true); }} className="rounded-full bg-tomato px-5 py-3 text-sm font-bold text-white">Add New Item</button>
              </div>
            </div>
          </div>
        )}

        {tab === 'items' && (
          <div className="space-y-5">
            <div className="flex flex-col justify-between gap-3 rounded-2xl bg-white p-4 md:flex-row">
              <div className="flex flex-1 flex-col gap-2 sm:flex-row">
                <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search menu items..." className="flex-1 rounded-xl border border-charcoal/12 px-3 py-2.5" />
                <select value={catFilter} onChange={(event) => setCatFilter(event.target.value)} className="rounded-xl border border-charcoal/12 px-3 py-2.5">
                  <option value="all">All Categories</option>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </div>
              <button type="button" onClick={() => { setEditingItem(null); setModalOpen(true); }} className="inline-flex items-center justify-center gap-2 rounded-full bg-tomato px-5 py-2.5 text-sm font-bold text-white"><Plus className="h-4 w-4" /> Add Food Item</button>
            </div>
            <div className="overflow-x-auto rounded-3xl border border-charcoal/10 bg-white">
              <table className="w-full text-left">
                <thead><tr className="border-b text-xs uppercase text-charcoal-muted"><th className="px-4 py-3">Dish</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Availability</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
                <tbody>
                  {filteredItems.map((item) => (
                    <tr key={item.id} className="border-b text-sm">
                      <td className="px-4 py-3"><div className="flex min-w-[200px] items-center gap-3">{item.image_url && <img src={item.image_url} alt="" className="h-12 w-14 rounded-xl object-cover" />}<strong>{item.name}</strong></div></td>
                      <td className="px-4 py-3 text-xs">{catMap.get(item.category_id) || '—'}</td>
                      <td className="px-4 py-3 font-bold">{item.half_price != null && item.full_price != null ? `${formatRupees(item.half_price)} / ${formatRupees(item.full_price)}` : formatRupees(item.offer_price ?? item.price)}</td>
                      <td className="px-4 py-3">
                        <button type="button" disabled={busyId === item.id} onClick={() => handleToggleAvailability(item)} className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${item.is_available ? 'bg-forest-light text-forest' : 'bg-tomato-light text-tomato-dark'}`}>
                          {item.is_available ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}{item.is_available ? 'Available' : 'Unavailable'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={() => { setEditingItem(item); setModalOpen(true); }} className="mr-2 rounded-lg border p-2" aria-label={`Edit ${item.name}`}><Pencil className="h-4 w-4" /></button>
                        <button type="button" onClick={() => handleDeleteItem(item)} className="rounded-lg border border-tomato/20 p-2 text-tomato" aria-label={`Delete ${item.name}`}><Trash2 className="h-4 w-4" /></button>
                      </td>
                    </tr>
                  ))}
                  {filteredItems.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-sm text-charcoal-soft">No items found.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'categories' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form onSubmit={handleSaveCategory} className="h-fit space-y-4 rounded-3xl border border-charcoal/10 bg-white p-6 lg:col-span-4">
              <h2 className="font-display text-xl font-bold">{editingCatId ? 'Edit Category' : 'Add Category'}</h2>
              <input required value={catName} onChange={(event) => setCatName(event.target.value)} placeholder="Category name" className="w-full rounded-xl border px-3 py-2.5" />
              <select value={catGroup} onChange={(event) => setCatGroup(event.target.value as Category['filter_group'])} className="w-full rounded-xl border px-3 py-2.5">
                <option value="best-sellers">Best Sellers</option><option value="momos">Momos</option><option value="snacks">Snacks</option><option value="combos">Combos</option>
              </select>
              <textarea value={catDescription} onChange={(event) => setCatDescription(event.target.value)} placeholder="Description" className="w-full rounded-xl border px-3 py-2.5" />
              <input value={catImage} onChange={(event) => setCatImage(event.target.value)} placeholder="Category image URL" className="w-full rounded-xl border px-3 py-2.5" />
              <input type="number" value={catOrder} onChange={(event) => setCatOrder(event.target.value)} placeholder="Display order" className="w-full rounded-xl border px-3 py-2.5" />
              <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={catEnabled} onChange={(event) => setCatEnabled(event.target.checked)} /> Category Enabled</label>
              <div className="flex gap-2"><button type="submit" disabled={catSaving} className="flex-1 rounded-full bg-tomato px-5 py-2.5 text-sm font-bold text-white">{editingCatId ? 'Save Changes' : 'Add Category'}</button>{editingCatId && <button type="button" onClick={resetCategory} className="rounded-full border px-4">Cancel</button>}</div>
            </form>
            <div className="space-y-3 lg:col-span-8">
              {categories.map((category) => (
                <div key={category.id} className="flex items-center justify-between rounded-2xl border border-charcoal/10 bg-white p-4">
                  <div><strong>{category.name}</strong><p className="text-xs text-charcoal-muted">Order {category.sort_order} · {items.filter((item) => item.category_id === category.id).length} items</p></div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => { setEditingCatId(category.id); setCatName(category.name); setCatGroup(category.filter_group); setCatDescription(category.description || ''); setCatImage(category.image_url || ''); setCatEnabled(category.is_enabled !== false); setCatOrder(String(category.sort_order)); }} className="rounded-lg border p-2"><Pencil className="h-4 w-4" /></button>
                    <button type="button" onClick={() => handleDeleteCategory(category)} className="rounded-lg border border-tomato/20 p-2 text-tomato"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <form onSubmit={handleSaveSettings} className="max-w-3xl space-y-4 rounded-3xl border border-charcoal/10 bg-white p-6">
            {(['restaurant_name', 'tagline', 'greeting', 'phone', 'whatsapp_number', 'address', 'opening_hours', 'description', 'instagram_url', 'facebook_url', 'google_maps_url', 'logo_url', 'cover_image_url'] as const).map((field) => (
              <div key={field}>
                <label className="mb-1 block text-xs font-bold uppercase text-charcoal-muted">{field.replace(/_/g, ' ')}</label>
                <input value={formSettings[field] ?? ''} onChange={(event) => setFormSettings({ ...formSettings, [field]: event.target.value })} className="w-full rounded-xl border px-3 py-2.5" />
              </div>
            ))}
            <button type="submit" disabled={settingsSaving} className="inline-flex items-center gap-2 rounded-full bg-tomato px-7 py-3 text-sm font-bold text-white">{settingsSaving && <Loader2 className="h-4 w-4 animate-spin" />} Save Settings</button>
          </form>
        )}

        {tab === 'password' && (
          currentAdminIsPrimary ? (
            <section className="max-w-xl rounded-3xl border border-saffron/70 bg-white p-6">
              <h2 className="font-display text-2xl font-bold">Primary Admin Password</h2>
              <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
                The primary admin credentials are managed with the <code>PRIMARY_ADMIN_EMAIL</code> and <code>PRIMARY_ADMIN_PASSWORD</code> Functions environment variables. Update those values and run <code>npm run init-primary-admin</code> against the production database. The primary admin cannot be changed or deleted from this dashboard.
              </p>
            </section>
          ) : (
            <form onSubmit={changePassword} className="max-w-xl space-y-4 rounded-3xl border border-charcoal/10 bg-white p-6">
              <h2 className="font-display text-2xl font-bold">Change Password</h2>
              <input type="password" minLength={8} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="New password" className="w-full rounded-xl border px-3 py-3" />
              <input type="password" minLength={8} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Confirm password" className="w-full rounded-xl border px-3 py-3" />
              <button type="submit" disabled={passwordSaving} className="rounded-full bg-tomato px-7 py-3 text-sm font-bold text-white">{passwordSaving ? 'Saving...' : 'Update Password'}</button>
            </form>
          )
        )}

        {tab === 'admins' && (
          <div className="grid gap-6 lg:grid-cols-2">
            <form onSubmit={createAdminAccount} className="space-y-4 rounded-3xl border border-charcoal/10 bg-white p-6">
              <div>
                <h2 className="font-display text-2xl font-bold">Create Admin Account</h2>
                <p className="mt-1 text-sm text-charcoal-muted">
                  The new admin can sign in with this email and password. Passwords are securely hashed on the server.
                </p>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-charcoal-muted">Admin Login ID / Email</label>
                <input type="email" required autoComplete="email" value={adminEmail} onChange={(event) => setAdminEmail(event.target.value)} placeholder="manager@example.com" className="w-full rounded-xl border px-3 py-3" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-charcoal-muted">Temporary Password</label>
                <input type="password" required minLength={8} autoComplete="new-password" value={adminPassword} onChange={(event) => setAdminPassword(event.target.value)} className="w-full rounded-xl border px-3 py-3" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-charcoal-muted">Confirm Password</label>
                <input type="password" required minLength={8} autoComplete="new-password" value={confirmAdminPassword} onChange={(event) => setConfirmAdminPassword(event.target.value)} className="w-full rounded-xl border px-3 py-3" />
              </div>
              <button type="submit" disabled={adminSaving} className="inline-flex items-center gap-2 rounded-full bg-forest px-7 py-3 text-sm font-bold text-white disabled:opacity-60">
                {adminSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserRoundPlus className="h-4 w-4" />}
                Create Admin
              </button>
              <p className="text-xs text-charcoal-muted">Share the credentials privately. The new admin should change their password after signing in.</p>
            </form>
            <section className="rounded-3xl border border-charcoal/10 bg-white p-6">
              <h2 className="font-display text-2xl font-bold">Admin Accounts</h2>
              <p className="mb-4 mt-1 text-sm text-charcoal-muted">These accounts can manage restaurant menu and settings.</p>
              <div className="space-y-3">
                {adminAccounts.map((account) => (
                  <div key={account.id} className="flex items-center justify-between gap-3 rounded-2xl border border-charcoal/10 p-4">
                    <span className="font-semibold">{account.email}</span>
                    <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold ${account.is_primary ? 'text-forest' : 'text-charcoal-muted'}`}>
                      {account.is_primary ? 'Primary Admin' : `Admin #${account.id}`}
                    </span>
                    {!account.is_primary && account.email !== currentAdminEmail && (
                        <button
                          type="button"
                          onClick={() => deleteAdminAccount(account)}
                          className="inline-flex items-center gap-1 rounded-full border border-tomato/25 px-3 py-1.5 text-xs font-bold text-tomato hover:bg-tomato-light"
                          aria-label={`Delete admin ${account.email}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {adminAccounts.length === 0 && <p className="py-8 text-center text-sm text-charcoal-muted">No admin accounts listed.</p>}
              </div>
            </section>
          </div>
        )}

        {tab === 'feedback' && (
          <section className="space-y-5">
            <div className="rounded-3xl border border-charcoal/10 bg-white p-6">
              <h2 className="font-display text-2xl font-bold">Private Customer Feedback</h2>
              <p className="mt-1 text-sm text-charcoal-muted">
                Only signed-in restaurant admins can access these ratings and suggestions.
              </p>
            </div>
            {feedbackLoading ? (
              <div className="flex justify-center rounded-3xl bg-white py-12"><Loader2 className="h-7 w-7 animate-spin text-tomato" /></div>
            ) : feedback.length === 0 ? (
              <div className="rounded-3xl border border-charcoal/10 bg-white px-6 py-12 text-center text-sm text-charcoal-muted">
                No customer feedback yet.
              </div>
            ) : (
              <div className="space-y-3">
                {feedback.map((entry) => (
                  <article key={entry.id} className="rounded-3xl border border-charcoal/10 bg-white p-5 shadow-card">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-1" aria-label={`${entry.rating} out of 5 stars`}>
                          {Array.from({ length: 5 }, (_, index) => (
                            <Star key={index} className={`h-4 w-4 ${index < entry.rating ? 'fill-saffron text-saffron-dark' : 'text-charcoal/20'}`} />
                          ))}
                          <span className="ml-1 text-xs font-bold text-charcoal-muted">{entry.rating}/5</span>
                        </div>
                        <p className="mt-2 text-xs font-bold text-charcoal">{entry.customer_name || 'Customer'}</p>
                      </div>
                      <time className="text-xs text-charcoal-soft" dateTime={entry.created_at}>
                        {new Date(`${entry.created_at.replace(' ', 'T')}Z`).toLocaleString()}
                      </time>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-charcoal">{entry.message}</p>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'qr' && <QrCodeStudio settings={settings} />}
      </main>
      <MenuItemModal open={modalOpen} onClose={() => setModalOpen(false)} categories={categories} editingItem={editingItem} onSave={handleSaveItem} />
    </div>
  );
}
