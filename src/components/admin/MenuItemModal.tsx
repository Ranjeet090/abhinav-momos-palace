import { useEffect, useState } from 'react';
import { X, Upload, Loader2, AlertCircle } from 'lucide-react';
import { Category, MenuItem } from '../../types/menu';
import { uploadMenuImage } from '../../services/menuService';

interface MenuItemModalProps {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  editingItem: MenuItem | null;
  onSave: (payload: Omit<MenuItem, 'id'>, editingId?: string) => Promise<void>;
}

async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) return file;
  const bitmap = await createImageBitmap(file);
  const maxDimension = 1600;
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) return file;
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.82)
  );
  bitmap.close();
  if (!blob) return file;
  return new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), {
    type: 'image/jpeg',
  });
}

export function MenuItemModal({
  open,
  onClose,
  categories,
  editingItem,
  onSave,
}: MenuItemModalProps) {
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [pricingMode, setPricingMode] = useState<'single' | 'half-full'>('single');
  const [price, setPrice] = useState('');
  const [halfPrice, setHalfPrice] = useState('');
  const [fullPrice, setFullPrice] = useState('');
  const [servingNote, setServingNote] = useState('');
  const [tagLabel, setTagLabel] = useState('');
  const [offerLabel, setOfferLabel] = useState('');
  const [discountAmount, setDiscountAmount] = useState('');
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isAvailable, setIsAvailable] = useState(true);
  const [isVegetarian, setIsVegetarian] = useState(true);
  const [isCombo, setIsCombo] = useState(false);
  const [comboText, setComboText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [sortOrder, setSortOrder] = useState('1');

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingItem) {
      setName(editingItem.name);
      setCategoryId(editingItem.category_id);
      setDescription(editingItem.description ?? '');
      const isHalfFull =
        editingItem.half_price !== null &&
        editingItem.half_price !== undefined &&
        editingItem.full_price !== null &&
        editingItem.full_price !== undefined;
      setPricingMode(isHalfFull ? 'half-full' : 'single');
      setPrice(editingItem.price != null ? String(editingItem.price) : '');
      setHalfPrice(editingItem.half_price != null ? String(editingItem.half_price) : '');
      setFullPrice(editingItem.full_price != null ? String(editingItem.full_price) : '');
      setServingNote(editingItem.serving_note ?? '');
      setTagLabel(editingItem.tag_label ?? '');
      setOfferLabel(editingItem.offer_label ?? '');
      const legacyDiscount =
        editingItem.price != null && editingItem.offer_price != null
          ? Math.max(0, editingItem.price - editingItem.offer_price)
          : 0;
      setDiscountAmount(
        editingItem.discount_amount != null
          ? String(editingItem.discount_amount)
          : legacyDiscount > 0
            ? String(legacyDiscount)
            : ''
      );
      setIsBestSeller(editingItem.is_best_seller);
      setIsAvailable(editingItem.is_available);
      setIsVegetarian(editingItem.is_vegetarian !== false);
      setIsCombo(editingItem.is_combo);
      setComboText((editingItem.combo_includes ?? []).join(', '));
      setImageUrl(editingItem.image_url ?? '');
      setSortOrder(String(editingItem.sort_order ?? 1));
    } else {
      setName('');
      setCategoryId(categories[0]?.id ?? '');
      setDescription('');
      setPricingMode('single');
      setPrice('');
      setHalfPrice('');
      setFullPrice('');
      setServingNote('');
      setTagLabel('');
      setOfferLabel('');
      setDiscountAmount('');
      setIsBestSeller(false);
      setIsAvailable(true);
      setIsVegetarian(true);
      setIsCombo(false);
      setComboText('');
      setImageUrl('');
      setSortOrder('1');
    }
  }, [open, editingItem, categories]);

  if (!open) return null;

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const optimizedFile = await compressImage(file);
      const publicUrl = await uploadMenuImage(optimizedFile);
      setImageUrl(publicUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent, addAnother = false) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please enter a food item name.');
      return;
    }
    if (!categoryId) {
      setError('Please select a category.');
      return;
    }
    if (discountAmount) {
      const parsedDiscount = Number(discountAmount);
      if (Number.isNaN(parsedDiscount) || parsedDiscount <= 0) {
        setError('Please enter a valid discount amount.');
        return;
      }
    }

    let finalPrice: number | null = null;
    let finalHalf: number | null = null;
    let finalFull: number | null = null;

    if (pricingMode === 'single') {
      const parsed = Number(price);
      if (!price || Number.isNaN(parsed) || parsed <= 0) {
        setError('Please enter a valid positive price.');
        return;
      }
      finalPrice = parsed;
    } else {
      const h = Number(halfPrice);
      const f = Number(fullPrice);
      if (!halfPrice || !fullPrice || Number.isNaN(h) || Number.isNaN(f) || h <= 0 || f <= 0) {
        setError('Please enter valid Half and Full prices.');
        return;
      }
      finalHalf = h;
      finalFull = f;
    }
    const discount = Number(discountAmount) || 0;
    const lowestPrice = finalHalf != null && finalFull != null
      ? Math.min(finalHalf, finalFull)
      : finalPrice;
    if (discount > 0 && (lowestPrice == null || discount >= lowestPrice)) {
      setError('Discount must be less than the item price.');
      return;
    }

    const comboIncludes = isCombo
      ? comboText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : null;

    const payload: Omit<MenuItem, 'id'> = {
      category_id: categoryId,
      name: name.trim(),
      description: description.trim() || null,
      price: finalPrice,
      half_price: finalHalf,
      full_price: finalFull,
      serving_note: servingNote.trim() || null,
      combo_includes: comboIncludes,
      image_url: imageUrl.trim() || null,
      is_best_seller: isBestSeller,
      is_available: isAvailable,
      is_vegetarian: isVegetarian,
      is_combo: isCombo,
      tag_label: tagLabel.trim() || null,
      offer_label: offerLabel.trim() || null,
      offer_price: null,
      discount_amount: discount,
      sort_order: Number(sortOrder) || 1,
    };

    setSaving(true);
    try {
      await onSave(payload, editingItem?.id);
      if (addAnother && !editingItem) {
        setName('');
        setDescription('');
        setPrice('');
        setHalfPrice('');
        setFullPrice('');
        setServingNote('');
        setTagLabel('');
        setOfferLabel('');
        setDiscountAmount('');
        setComboText('');
        setImageUrl('');
        setSortOrder(String(Number(sortOrder) + 1));
      } else {
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save item.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/55 p-3 sm:p-6 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="menu-item-modal-title"
    >
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl border border-charcoal/10">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-charcoal/10 bg-white px-6 py-4">
          <h2
            id="menu-item-modal-title"
            className="font-display text-xl font-bold text-charcoal"
          >
            {editingItem ? 'Edit Menu Item' : 'Add New Menu Item'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-charcoal-soft hover:bg-ivory hover:text-charcoal transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-tomato/30 bg-tomato-light px-4 py-3 text-xs font-semibold text-tomato-dark">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Photo Upload */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.12em] text-charcoal-muted mb-2">
              Food Photograph
            </label>
            <div className="flex flex-col sm:flex-row gap-4 items-start">
              <div className="h-28 w-36 shrink-0 overflow-hidden rounded-2xl border border-charcoal/10 bg-ivory">
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt="Food preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[11px] font-medium text-charcoal-soft px-2 text-center">
                    No photo selected
                  </div>
                )}
              </div>
              <div className="flex-1 w-full space-y-2.5">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-forest px-4 py-2 text-xs font-semibold text-white hover:bg-forest-dark transition-colors">
                  {uploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>{uploading ? 'Uploading...' : 'Upload Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFile}
                    disabled={uploading}
                    className="sr-only"
                  />
                </label>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Or paste an image URL (/images/... or https://...)"
                  className="w-full rounded-xl border border-charcoal/15 bg-ivory px-3.5 py-2 text-xs text-charcoal focus:border-tomato focus:outline-none"
                />
                <p className="text-[11px] text-charcoal-soft">
                  Max 5 MB (JPG, PNG, WebP). Uploaded files are stored in the
                  Supabase `menu-images` bucket.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.12em] text-charcoal-muted mb-1.5">
                Item Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Paneer Afghani Momos"
                className="w-full rounded-xl border border-charcoal/15 bg-white px-3.5 py-2.5 text-sm text-charcoal focus:border-tomato focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.12em] text-charcoal-muted mb-1.5">
                Category *
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-charcoal/15 bg-white px-3.5 py-2.5 text-sm text-charcoal focus:border-tomato focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Pricing Mode */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.12em] text-charcoal-muted mb-2">
              Pricing Format
            </label>
            <div className="flex gap-2 mb-3">
              <button
                type="button"
                onClick={() => setPricingMode('single')}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  pricingMode === 'single'
                    ? 'bg-charcoal text-white'
                    : 'bg-ivory text-charcoal-muted border border-charcoal/10'
                }`}
              >
                Single Price
              </button>
              <button
                type="button"
                onClick={() => setPricingMode('half-full')}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  pricingMode === 'half-full'
                    ? 'bg-charcoal text-white'
                    : 'bg-ivory text-charcoal-muted border border-charcoal/10'
                }`}
              >
                Half / Full Price
              </button>
            </div>

            {pricingMode === 'single' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-charcoal-muted mb-1">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="200"
                    className="w-full rounded-xl border border-charcoal/15 px-3.5 py-2.5 text-sm font-bold text-charcoal focus:border-tomato focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal-muted mb-1">
                    Serving Note (optional)
                  </label>
                  <input
                    type="text"
                    value={servingNote}
                    onChange={(e) => setServingNote(e.target.value)}
                    placeholder="e.g. 8 pcs, 2 pcs, 10 pcs"
                    className="w-full rounded-xl border border-charcoal/15 px-3.5 py-2.5 text-sm text-charcoal focus:border-tomato focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-charcoal-muted mb-1">
                    Half Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={halfPrice}
                    onChange={(e) => setHalfPrice(e.target.value)}
                    placeholder="120"
                    className="w-full rounded-xl border border-charcoal/15 px-3.5 py-2.5 text-sm font-bold text-charcoal focus:border-tomato focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal-muted mb-1">
                    Full Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={fullPrice}
                    onChange={(e) => setFullPrice(e.target.value)}
                    placeholder="160"
                    className="w-full rounded-xl border border-charcoal/15 px-3.5 py-2.5 text-sm font-bold text-charcoal focus:border-tomato focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.12em] text-charcoal-muted mb-1.5">
              Short Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief appetizing description shown on the menu card."
              className="w-full rounded-xl border border-charcoal/15 px-3.5 py-2.5 text-sm text-charcoal focus:border-tomato focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.12em] text-charcoal-muted mb-1.5">
                Badge Label (optional)
              </label>
              <input
                type="text"
                value={tagLabel}
                onChange={(e) => setTagLabel(e.target.value)}
                placeholder="e.g. Afghani Momos"
                className="w-full rounded-xl border border-charcoal/15 px-3.5 py-2 text-sm text-charcoal focus:border-tomato focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.12em] text-charcoal-muted mb-1.5">
                Sort Order
              </label>
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full rounded-xl border border-charcoal/15 px-3.5 py-2 text-sm text-charcoal focus:border-tomato focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-saffron/70 bg-saffron-light/60 p-4">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-charcoal-muted">
              Offer / Promotion
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-charcoal-muted mb-1.5">
                  Offer Label
                </label>
                <input
                  type="text"
                  value={offerLabel}
                  onChange={(e) => setOfferLabel(e.target.value)}
                  placeholder="e.g. Today Special, 10% OFF"
                  className="w-full rounded-xl border border-charcoal/15 bg-white px-3.5 py-2.5 text-sm text-charcoal focus:border-tomato focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-charcoal-muted mb-1.5">
                  Discount Amount (₹)
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(e.target.value)}
                  placeholder="Amount to subtract from price"
                  className="w-full rounded-xl border border-charcoal/15 bg-white px-3.5 py-2.5 text-sm font-bold text-charcoal focus:border-tomato focus:outline-none"
                />
              </div>
            </div>
            <p className="mt-2 text-xs text-charcoal-muted">
              This amount is subtracted from the regular price. The original price will be shown crossed out.
            </p>
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap gap-4 rounded-2xl bg-ivory p-4 border border-charcoal/8">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-charcoal">
              <input
                type="checkbox"
                checked={isVegetarian}
                onChange={(e) => setIsVegetarian(e.target.checked)}
                className="h-4 w-4 rounded border-charcoal/30 accent-forest"
              />
              <span>Vegetarian</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-charcoal">
              <input
                type="checkbox"
                checked={isBestSeller}
                onChange={(e) => setIsBestSeller(e.target.checked)}
                className="h-4 w-4 rounded border-charcoal/30 accent-tomato"
              />
              <span>Best Seller</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-charcoal">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                className="h-4 w-4 rounded border-charcoal/30 accent-forest"
              />
              <span>Available</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-charcoal">
              <input
                type="checkbox"
                checked={isCombo}
                onChange={(e) => setIsCombo(e.target.checked)}
                className="h-4 w-4 rounded border-charcoal/30 accent-saffron-dark"
              />
              <span>Combo Platter</span>
            </label>
          </div>

          {isCombo && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.12em] text-charcoal-muted mb-1.5">
                Combo Includes (comma-separated)
              </label>
              <input
                type="text"
                value={comboText}
                onChange={(e) => setComboText(e.target.value)}
                placeholder="2 Afghani, 2 Gravy, 2 Kurkure, 2 Steam, 2 Fried"
                className="w-full rounded-xl border border-charcoal/15 px-3.5 py-2.5 text-sm text-charcoal focus:border-tomato focus:outline-none"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-charcoal/10 pt-5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-charcoal/15 px-5 py-2.5 text-sm font-semibold text-charcoal hover:bg-ivory transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center gap-2 rounded-full bg-tomato px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-tomato-dark disabled:opacity-60 transition-colors"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editingItem ? 'Save Changes' : 'Add Item'}</span>
            </button>
            {!editingItem && (
              <button
                type="button"
                disabled={saving || uploading}
                onClick={(event) =>
                  void handleSubmit(event as unknown as React.FormEvent, true)
                }
                className="inline-flex items-center justify-center rounded-full border border-forest/30 bg-forest-light px-5 py-2.5 text-sm font-semibold text-forest disabled:opacity-60"
              >
                Save &amp; Add Another
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
