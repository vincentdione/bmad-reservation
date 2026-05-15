'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { usePropertyById, useUpdateProperty, useUploadMedia, useDeleteMedia } from '@/lib/query';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { ChevronLeftIcon, PlusIcon, TrashIcon } from '@/components/ui/Icons';
import { useToast } from '@/providers/toast-provider';

const propertyTypes = [
  { label: 'Maison', value: 'house' },
  { label: 'Appartement', value: 'apartment' },
  { label: 'Villa', value: 'villa' },
  { label: 'Studio', value: 'studio' },
  { label: 'Chalet', value: 'guesthouse' },
  { label: 'Loft', value: 'room' },
];

const cancellationPolicies = [
  { value: 'FLEXIBLE', label: 'Flexible' },
  { value: 'MODERATE', label: 'Modéré' },
  { value: 'STRICT', label: 'Strict' },
];

export default function EditPropertyPage() {
  const params = useParams();
  const router = useRouter();
  const { addToast } = useToast();
  const id = params?.id as string;
  const { data: property, isLoading, error } = usePropertyById(id);
  const update = useUpdateProperty();

  const [form, setForm] = useState({
    title: '', description: '', propertyType: 'house',
    city: '', address: '', country: 'SN',
    basePrice: '', maxGuests: '2', bedrooms: '1', beds: '1', bathrooms: '1',
    minNights: '1', cancellationPolicy: 'FLEXIBLE',
    instantBook: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const upload = useUploadMedia();
  const deleteMedia = useDeleteMedia();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (property) {
      setForm({
        title: property.title || '',
        description: property.description || '',
        propertyType: property.propertyType || 'house',
        city: property.city || '',
        address: property.address || '',
        country: property.country || 'SN',
        basePrice: String(property.basePrice || ''),
        maxGuests: String(property.maxGuests || '2'),
        bedrooms: String(property.bedrooms || '1'),
        beds: String(property.beds || '1'),
        bathrooms: String(property.bathrooms || '1'),
        minNights: String(property.minNights || '1'),
        cancellationPolicy: property.cancellationPolicy || 'FLEXIBLE',
        instantBook: property.instantBook || false,
      });
    }
  }, [property]);

  const updateField = (field: string, value: string | boolean) =>
    setForm((f) => ({ ...f, [field]: value }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.title.trim()) e.title = 'Titre requis';
    if (!form.city.trim()) e.city = 'Ville requise';
    if (!form.address.trim()) e.address = 'Adresse requise';
    if (!form.basePrice || Number(form.basePrice) <= 0) e.basePrice = 'Prix valide requis';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || !property) return;

    try {
      await update.mutateAsync({
        id: property.id,
        data: {
          title: form.title,
          description: form.description,
          propertyType: form.propertyType,
          city: form.city,
          address: form.address,
          country: form.country,
          basePrice: Number(form.basePrice),
          maxGuests: Number(form.maxGuests),
          bedrooms: Number(form.bedrooms),
          beds: Number(form.beds),
          bathrooms: Number(form.bathrooms),
          minNights: Number(form.minNights),
          cancellationPolicy: form.cancellationPolicy,
          instantBook: form.instantBook,
        },
      });
      addToast({ type: 'success', title: 'Propriété mise à jour' });
      router.push('/dashboard/properties');
    } catch {
      addToast({ type: 'error', title: 'Erreur', message: 'Impossible de modifier' });
    }
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    for (const f of Array.from(files)) {
      try {
        await upload.mutateAsync({ propertyId: id, file: f });
      } catch {
        addToast({ type: 'error', title: 'Erreur', message: `Échec pour ${f.name}` });
      }
    }
    setUploading(false);
  };

  const handleDeleteMedia = async (mediaId: string) => {
    try {
      await deleteMedia.mutateAsync(mediaId);
      addToast({ type: 'success', title: 'Image supprimée' });
    } catch {
      addToast({ type: 'error', title: 'Erreur', message: 'Impossible de supprimer' });
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error || !property) {
    return (
      <Card className="p-12 text-center">
        <p className="text-red-600 mb-4">Propriété introuvable</p>
        <Link href="/dashboard/properties">
          <Button variant="ghost">Retour</Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/properties" className="p-2 hover:bg-surface-100 rounded-xl">
          <ChevronLeftIcon className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="font-display text-2xl font-bold text-surface-900">Modifier la propriété</h1>
          <p className="text-surface-500 mt-1">{property.title}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid lg:grid-cols-2 gap-8">
          <div className="space-y-6">
            <Card className="p-6 space-y-5">
              <h2 className="font-display text-lg font-semibold text-surface-900">Informations générales</h2>

              <Input id="title" label="Titre" value={form.title} onChange={(e) => updateField('title', e.target.value)} error={errors.title} />

              <div>
                <label htmlFor="desc" className="block text-sm font-medium text-surface-700 mb-1">Description</label>
                <textarea id="desc" rows={4} className="block w-full rounded-lg border border-surface-300 bg-white px-4 py-2.5 text-surface-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-400/20 resize-none" value={form.description} onChange={(e) => updateField('description', e.target.value)} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input id="city" label="Ville" value={form.city} onChange={(e) => updateField('city', e.target.value)} error={errors.city} />
                <Input id="country" label="Pays" value={form.country} onChange={(e) => updateField('country', e.target.value)} />
              </div>

              <Input id="address" label="Adresse" value={form.address} onChange={(e) => updateField('address', e.target.value)} error={errors.address} />

              <div>
                <label className="block text-sm font-medium text-surface-700 mb-2">Type</label>
                <div className="flex flex-wrap gap-2">
                  {propertyTypes.map((t) => (
                    <button key={t.value} type="button" onClick={() => updateField('propertyType', t.value)}
                      className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${form.propertyType === t.value ? 'bg-brand-500 text-white' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'}`}
                    >{t.label}</button>
                  ))}
                </div>
              </div>
            </Card>

            <Card className="p-6 space-y-5">
              <h2 className="font-display text-lg font-semibold text-surface-900">Capacité</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Input id="mg" label="Max voyageurs" type="number" min={1} value={form.maxGuests} onChange={(e) => updateField('maxGuests', e.target.value)} />
                <Input id="br" label="Chambres" type="number" min={0} value={form.bedrooms} onChange={(e) => updateField('bedrooms', e.target.value)} />
                <Input id="bed" label="Lits" type="number" min={0} value={form.beds} onChange={(e) => updateField('beds', e.target.value)} />
                <Input id="ba" label="Sdb" type="number" min={0} value={form.bathrooms} onChange={(e) => updateField('bathrooms', e.target.value)} />
              </div>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-surface-900">Photos</h2>

              {property.media && property.media.length > 0 && (
                <div className="grid grid-cols-2 gap-3">
                  {property.media.map((m) => (
                    <div key={m.id} className="relative group aspect-[4/3] rounded-xl overflow-hidden bg-surface-100">
                      <img src={m.url} alt={m.alt || ''} className="w-full h-full object-cover" />
                      <button type="button" onClick={() => handleDeleteMedia(m.id)}
                        className="absolute top-2 right-2 p-1.5 bg-black/50 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500">
                        <TrashIcon className="h-4 w-4" />
                      </button>
                      {m.isCover && <span className="absolute bottom-2 left-2 text-[10px] font-semibold bg-brand-500 text-white px-2 py-0.5 rounded">Couverture</span>}
                    </div>
                  ))}
                </div>
              )}

              <div className="border-2 border-dashed border-surface-300 rounded-xl p-6 text-center hover:border-brand-400 transition-colors">
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" multiple
                  onChange={(e) => handleFileUpload(e.target.files)} className="hidden" />
                <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
                  className="flex flex-col items-center gap-2 w-full cursor-pointer disabled:opacity-50">
                  <PlusIcon className="h-8 w-8 text-surface-400" />
                  <span className="text-sm text-surface-500">{uploading ? 'Upload en cours...' : 'Ajouter des photos'}</span>
                </button>
              </div>
            </Card>

            <Card className="p-6 space-y-5">
              <h2 className="font-display text-lg font-semibold text-surface-900">Tarification</h2>
              <div className="grid grid-cols-2 gap-4">
                <Input id="bp" label="Prix / nuit (FCFA)" type="number" min={0} value={form.basePrice} onChange={(e) => updateField('basePrice', e.target.value)} error={errors.basePrice} />
                <Input id="mn" label="Nuits min" type="number" min={1} value={form.minNights} onChange={(e) => updateField('minNights', e.target.value)} />
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 mb-2">Annulation</label>
                <select value={form.cancellationPolicy} onChange={(e) => updateField('cancellationPolicy', e.target.value)}
                  className="block w-full rounded-lg border border-surface-300 bg-white px-4 py-2.5 text-surface-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-400/20">
                  {cancellationPolicies.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-3 text-sm text-surface-700 cursor-pointer">
                <input type="checkbox" checked={form.instantBook} onChange={(e) => updateField('instantBook', e.target.checked)} className="h-4 w-4 rounded border-surface-300 text-brand-500 focus:ring-brand-400" />
                Réservation instantanée
              </label>
            </Card>

            <Card className="p-6 space-y-4">
              <Button type="submit" className="w-full" size="lg" disabled={update.isPending}>
                {update.isPending ? <Spinner size="sm" /> : 'Enregistrer les modifications'}
              </Button>
              <Link href="/dashboard/properties">
                <Button type="button" variant="ghost" className="w-full">Annuler</Button>
              </Link>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}
