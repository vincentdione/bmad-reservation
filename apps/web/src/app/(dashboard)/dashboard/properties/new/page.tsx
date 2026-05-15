'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useCreateProperty, useUploadMedia } from '@/lib/query';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { ChevronLeftIcon, PlusIcon } from '@/components/ui/Icons';
import { useToast } from '@/providers/toast-provider';
import Link from 'next/link';

const propertyTypes = [
  { label: 'Maison', value: 'house' },
  { label: 'Appartement', value: 'apartment' },
  { label: 'Villa', value: 'villa' },
  { label: 'Studio', value: 'studio' },
  { label: 'Chalet', value: 'guesthouse' },
  { label: 'Loft', value: 'room' },
];
const cancellationPolicies = [
  { value: 'FLEXIBLE', label: 'Flexible - Annulation gratuite 24h avant' },
  { value: 'MODERATE', label: 'Modéré - Remboursement 50% 5 jours avant' },
  { value: 'STRICT', label: 'Strict - Remboursement 50% 7 jours avant' },
  { value: 'SUPER_STRICT', label: 'Très strict - Remboursement 50% 14 jours avant' },
];

export default function NewPropertyPage() {
  const router = useRouter();
  const { addToast } = useToast();
  const createProperty = useCreateProperty();
  const uploadMedia = useUploadMedia();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [createdId, setCreatedId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadedCount, setUploadedCount] = useState(0);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);

  const [form, setForm] = useState({
    title: '', description: '', propertyType: 'house',
    city: '', address: '', country: 'SN',
    basePrice: '', maxGuests: '2', bedrooms: '1', beds: '1', bathrooms: '1',
    minNights: '1', cancellationPolicy: 'FLEXIBLE',
    instantBook: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const update = (field: string, value: string | boolean) =>
    setForm((f) => ({ ...f, [field]: value }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.title.trim()) e.title = 'Titre requis';
    if (!form.city.trim()) e.city = 'Ville requise';
    if (!form.address.trim()) e.address = 'Adresse requise';
    if (!form.basePrice || Number(form.basePrice) <= 0) e.basePrice = 'Prix valide requis';
    if (Number(form.maxGuests) < 1) e.maxGuests = 'Minimum 1 voyageur';
    if (form.description.length < 50) e.description = 'Minimum 50 caractères';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || !createdId) return;
    setUploading(true);
    setUploadErrors([]);
    const errors: string[] = [];
    for (const file of Array.from(files)) {
      try {
        await uploadMedia.mutateAsync({ propertyId: createdId, file });
        setUploadedCount((c) => c + 1);
      } catch {
        errors.push(file.name);
      }
    }
    if (errors.length > 0) setUploadErrors(errors);
    setUploading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      const desc = form.description || 'Magnifique propriété située dans un quartier calme et prisé. Profitez d un cadre exceptionnel pour des vacances inoubliables.';
      if (desc.length < 50) {
        setErrors((e) => ({ ...e, description: 'Minimum 50 caractères' }));
        return;
      }
      const result = await createProperty.mutateAsync({
        title: form.title,
        description: desc,
        propertyType: form.propertyType,
        roomType: 'entire_place',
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
        status: 'DRAFT',
      });
      setCreatedId(result?.id || result?.['id']);
      addToast({ type: 'success', title: 'Propriété créée !' });
    } catch {
      addToast({ type: 'error', title: 'Erreur', message: 'Impossible de créer la propriété' });
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/properties" className="p-2 hover:bg-surface-100 rounded-xl">
          <ChevronLeftIcon className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="font-display text-2xl font-bold text-surface-900">Nouvelle propriété</h1>
          <p className="text-surface-500 mt-1">Créez une nouvelle annonce</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6 space-y-5">
              <h2 className="font-display text-lg font-semibold text-surface-900">Informations générales</h2>

              <Input id="title" label="Titre de l'annonce" placeholder="Ex: Villa avec piscine vue mer" value={form.title} onChange={(e) => update('title', e.target.value)} error={errors.title} />

              <div>
                <label htmlFor="desc" className="block text-sm font-medium text-surface-700 mb-1">Description</label>
                <textarea id="desc" rows={4} className={`block w-full rounded-lg border bg-white px-4 py-2.5 text-surface-900 placeholder:text-surface-400 focus:outline-none focus:ring-2 transition-colors resize-none ${errors.description ? 'border-red-500 focus:ring-red-400/20' : 'border-surface-300 focus:border-brand-500 focus:ring-brand-400/20'}`} placeholder="Décrivez votre propriété (min. 50 caractères)..." value={form.description} onChange={(e) => update('description', e.target.value)} />
                {errors.description && <p className="text-sm text-red-500 mt-1">{errors.description}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input id="city" label="Ville" placeholder="Dakar" value={form.city} onChange={(e) => update('city', e.target.value)} error={errors.city} />
                <Input id="country" label="Pays" value={form.country} onChange={(e) => update('country', e.target.value)} />
              </div>

              <Input id="address" label="Adresse" placeholder="123 Rue des Plages" value={form.address} onChange={(e) => update('address', e.target.value)} error={errors.address} />

              <div>
                <label className="block text-sm font-medium text-surface-700 mb-2">Type de propriété</label>
                <div className="flex flex-wrap gap-2">
                  {propertyTypes.map((t, i) => (
                    <button key={t.value + '-' + i} type="button" onClick={() => update('propertyType', t.value)}
                      className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${form.propertyType === t.value ? 'bg-brand-500 text-white' : 'bg-surface-100 text-surface-600 hover:bg-surface-200'}`}
                    >{t.label}</button>
                  ))}
                </div>
              </div>
            </Card>

            <Card className="p-6 space-y-5">
              <h2 className="font-display text-lg font-semibold text-surface-900">Capacité & pièces</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Input id="mg" label="Max voyageurs" type="number" min={1} value={form.maxGuests} onChange={(e) => update('maxGuests', e.target.value)} error={errors.maxGuests} />
                <Input id="br" label="Chambres" type="number" min={0} value={form.bedrooms} onChange={(e) => update('bedrooms', e.target.value)} />
                <Input id="bed" label="Lits" type="number" min={0} value={form.beds} onChange={(e) => update('beds', e.target.value)} />
                <Input id="ba" label="Salles de bain" type="number" min={0} value={form.bathrooms} onChange={(e) => update('bathrooms', e.target.value)} />
              </div>
            </Card>

            <Card className="p-6 space-y-5">
              <h2 className="font-display text-lg font-semibold text-surface-900">Tarification</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <Input id="bp" label="Prix / nuit (FCFA)" type="number" min={0} value={form.basePrice} onChange={(e) => update('basePrice', e.target.value)} error={errors.basePrice} />
                <Input id="mn" label="Nuits minimum" type="number" min={1} value={form.minNights} onChange={(e) => update('minNights', e.target.value)} />
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 mb-2">Politique d&apos;annulation</label>
                <select value={form.cancellationPolicy} onChange={(e) => update('cancellationPolicy', e.target.value)}
                  className="block w-full rounded-lg border border-surface-300 bg-white px-4 py-2.5 text-surface-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-400/20">
                  {cancellationPolicies.map((p) => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-3 text-sm text-surface-700 cursor-pointer">
                <input type="checkbox" checked={form.instantBook} onChange={(e) => update('instantBook', e.target.checked)} className="h-4 w-4 rounded border-surface-300 text-brand-500 focus:ring-brand-400" />
                Réservation instantanée
              </label>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-surface-900">Images</h2>
              <div
                className="border-2 border-dashed border-surface-300 rounded-2xl p-8 text-center hover:border-brand-400 transition-colors cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                <PlusIcon className="h-8 w-8 text-surface-300 mx-auto mb-2" />
                <p className="text-sm text-surface-500">Cliquez pour ajouter des images</p>
                <p className="text-xs text-surface-400 mt-1">PNG, JPG jusqu&apos;à 10 Mo</p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg"
                multiple
                className="hidden"
                onChange={(e) => handleFileUpload(e.target.files)}
                disabled={!createdId || uploading}
              />
              {!createdId && (
                <p className="text-xs text-surface-400 text-center">Créez d&apos;abord la propriété</p>
              )}
              {uploading && (
                <div className="flex items-center justify-center gap-2 text-sm text-surface-500">
                  <Spinner size="sm" /> Upload en cours…
                </div>
              )}
              {uploadedCount > 0 && (
                <p className="text-xs text-green-600 text-center">{uploadedCount} image(s) uploadée(s)</p>
              )}
              {uploadErrors.length > 0 && (
                <p className="text-xs text-red-500 text-center">Échec: {uploadErrors.join(', ')}</p>
              )}
            </Card>

            <Card className="p-6 space-y-4">
              {createdId ? (
                <>
                  <Link href="/dashboard/properties">
                    <Button type="button" className="w-full" size="lg">
                      Voir mes propriétés
                    </Button>
                  </Link>
                  <p className="text-xs text-surface-400 text-center">
                    Vous pouvez ajouter des images ci-dessus
                  </p>
                </>
              ) : (
                <>
                  <Button type="submit" className="w-full" size="lg" disabled={createProperty.isPending}>
                    {createProperty.isPending ? <Spinner size="sm" /> : 'Créer l\'annonce'}
                  </Button>
                  <Link href="/dashboard/properties">
                    <Button type="button" variant="ghost" className="w-full">Annuler</Button>
                  </Link>
                </>
              )}
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}
