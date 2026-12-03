import React, { useState } from 'react';
import { MapPin, Check } from 'lucide-react';
import type { BenefitCardType, LangCode, SportId, UserLocation, Venue } from '../core/types';
import { SPORT_LABELS_EN, UI_TEXT } from '../core/i18n';
import { SPORT_CATEGORIES } from '../core/venuesData';
import { searchPolishStreetAutocomplete } from '../core/geoEngine';

interface Props {
  lang: LangCode;
  userOrigin: UserLocation;
  activeSport: SportId;
  targetVenue?: Venue;
  onClose: () => void;
  onAddOrUpdateVenue: (venue: Venue) => void;
}

const CARD_CHECKS: { id: Exclude<BenefitCardType, 'none'>; label: string }[] = [
  { id: 'multisport_plus', label: 'MultiSport Plus' },
  { id: 'multisport_classic', label: 'MultiSport Light' },
  { id: 'medicover', label: 'Medicover Sport' },
  { id: 'fitprofit', label: 'FitProfit' },
  { id: 'pzu_sport', label: 'PZU Sport' }
];

export const SubmitVenueModal: React.FC<Props> = ({
  lang,
  userOrigin,
  activeSport,
  targetVenue,
  onClose,
  onAddOrUpdateVenue
}) => {
  const t = UI_TEXT[lang];
  const isClaim = !!targetVenue;

  const [name, setName] = useState(targetVenue?.name || '');
  const [city, setCity] = useState(targetVenue?.city || userOrigin.cityName || 'Warszawa');
  const [address, setAddress] = useState(targetVenue?.address || '');
  const [sport, setSport] = useState<SportId>(
    targetVenue?.sports[0] || (activeSport === 'all' ? 'kosz' : activeSport)
  );
  const [indoor, setIndoor] = useState<boolean>(targetVenue ? targetVenue.indoor : true);
  const [phone, setPhone] = useState(targetVenue?.phone || '');
  const [website, setWebsite] = useState(
    targetVenue && !targetVenue.officialUrl.includes('openstreetmap.org')
      ? targetVenue.officialUrl
      : ''
  );
  const [hours, setHours] = useState(targetVenue?.temperatureInfo || 'Pon–Ndz 07:00–22:00');
  const [acceptedCards, setAcceptedCards] = useState<Exclude<BenefitCardType, 'none'>[]>(
    targetVenue?.acceptedCards || ['multisport_plus', 'medicover']
  );
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const toggleCard = (id: Exclude<BenefitCardType, 'none'>) => {
    setAcceptedCards((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);

    let lat = targetVenue?.lat ?? userOrigin.lat + 0.004;
    let lng = targetVenue?.lng ?? userOrigin.lng + 0.005;

    if (!targetVenue && address.trim().length >= 3) {
      try {
        const matches = await searchPolishStreetAutocomplete(
          `${address}, ${city}`,
          userOrigin.lat,
          userOrigin.lng
        );
        if (matches[0]) {
          lat = matches[0].lat;
          lng = matches[0].lng;
        }
      } catch {
        // Fallback smoothly to active city coordinates
      }
    }

    const cleanUrl = website.trim()
      ? website.trim().startsWith('http')
        ? website.trim()
        : `https://${website.trim()}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${name.trim()} ${address.trim()} ${city}`
        )}`;

    const newVenue: Venue = {
      ...(targetVenue || {
        id: `custom-${Date.now()}`,
        shortName: name.trim().slice(0, 30),
        district: city,
        realPhotoUrl: null,
        photoSourceLabel: `${city} · zgłoszony obiekt`,
        categoryType: 'online',
        categoryLabel: isClaim
          ? 'Zaktualizowany przez właściciela'
          : 'Nowy obiekt (podgląd lokalny)',
        availabilityState: 'live',
        nextSlots: ['Sprawdź grafik'],
        pricingMode: sport === 'kosz' || sport === 'padel' || sport === 'pilka' || sport === 'siatka' || sport === 'rakiety' ? 'court' : 'person',
        basePricePln: sport === 'fitness' || sport === 'basen' ? 35 : 150,
        multisportDiscountPln: acceptedCards.length > 0 ? 15 : 0,
        googleRating: null,
        googleReviewsCount: null,
        surface: indoor ? 'Obiekt kryty · zgłoszony' : 'Obiekt zewnętrzny · zgłoszony',
        dimensions: `${city} · ${address || city}`,
        equipmentNote: 'Obiekt dodany z formularza społecznościowego',
        parkingInfo: address ? `Adres: ${address}, ${city}` : city,
        email: '',
        highlights: [hours],
        sectors3D: [
          {
            id: 's1',
            name: name.trim().slice(0, 34),
            sportLabel: hours,
            specs: address || city,
            status: 'Zgłoszono',
            heightMeters: indoor ? 10 : 3,
            color: '#16a34a',
            offsetBox: [0, 0, 36, 22]
          }
        ]
      }),
      city: city.trim() || 'Polska',
      name: name.trim(),
      shortName: name.trim().slice(0, 30),
      address: address.trim() || city,
      lat,
      lng,
      officialUrl: cleanUrl,
      sports: targetVenue ? Array.from(new Set([sport, ...targetVenue.sports])) : [sport],
      indoor,
      shelterBadge: indoor ? 'Obiekt kryty · Zgłoszony' : 'Obiekt otwarty · Zgłoszony',
      temperatureInfo: hours,
      availabilityHeadline: hours,
      acceptedCards,
      phone: phone.trim()
    };

    const submissionPayload = JSON.stringify(
      {
        mode: isClaim ? 'CLAIM_OR_UPDATE' : 'NEW_VENUE',
        name: newVenue.name,
        city: newVenue.city,
        address: newVenue.address,
        sports: newVenue.sports,
        acceptedCards,
        hours,
        phone,
        website: cleanUrl
      },
      null,
      2
    );

    if (navigator.clipboard) {
      navigator.clipboard.writeText(submissionPayload).catch(() => {});
    }

    onAddOrUpdateVenue(newVenue);
    setSubmitting(false);
    setDone(true);
    setTimeout(() => onClose(), 1100);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" style={{ maxWidth: 520, maxHeight: '88vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {t.submitModalEyebrow}
        </div>
        <h3 style={{ margin: '4px 0 12px', fontSize: 18 }}>
          {isClaim ? t.submitModalTitleClaim : t.submitModalTitleNew}
        </h3>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <label className="form-field-lbl">
              <span>{lang === 'en' ? 'Venue name *' : 'Nazwa obiektu / klubu *'}</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={lang === 'en' ? 'e.g. Boxing Gym / School Hall' : 'np. Hala LO / Klub Sportowy'}
                className="form-input"
              />
            </label>
            <label className="form-field-lbl">
              <span>{lang === 'en' ? 'City *' : 'Miasto *'}</span>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="form-input"
              />
            </label>
          </div>

          <label className="form-field-lbl">
            <span>{lang === 'en' ? 'Street & number' : 'Ulica i numer'}</span>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={lang === 'en' ? 'e.g. Nakielska 70' : 'np. ul. Nakielska 70'}
                className="form-input"
              />
            </div>
          </label>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <label className="form-field-lbl">
              <span>{lang === 'en' ? 'Primary sport' : 'Główna dyscyplina'}</span>
              <select
                value={sport}
                onChange={(e) => setSport(e.target.value as SportId)}
                className="form-input"
              >
                {SPORT_CATEGORIES.filter((s) => s.id !== 'all').map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'en' ? SPORT_LABELS_EN[c.id].short : c.shortLabel}
                  </option>
                ))}
              </select>
            </label>

            <label className="form-field-lbl">
              <span>{lang === 'en' ? 'Opening hours' : 'Godziny (np. weekendy)'}</span>
              <input
                type="text"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="form-input"
              />
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <label className="form-field-lbl">
              <span>{lang === 'en' ? 'Official website / photo link' : 'Oficjalna strona WWW'}</span>
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://..."
                className="form-input"
              />
            </label>
            <label className="form-field-lbl">
              <span>{lang === 'en' ? 'Phone number' : 'Telefon do rezerwacji'}</span>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+48 ..."
                className="form-input"
              />
            </label>
          </div>

          <div>
            <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 5 }}>
              {lang === 'en' ? 'Accepted sport benefit cards:' : 'Honorowane karty sportowe:'}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {CARD_CHECKS.map((c) => {
                const on = acceptedCards.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`benefit-card-chip ${on ? 'active' : ''}`}
                    style={{ width: 'auto', padding: '5px 9px', fontSize: 11 }}
                    onClick={() => toggleCard(c.id)}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="popover-switch-row" style={{ paddingTop: 4 }}>
            <span>{lang === 'en' ? 'Indoor heated venue (roof)' : 'Obiekt kryty (pod dachem / całoroczny)'}</span>
            <input
              type="checkbox"
              checked={indoor}
              onChange={(e) => setIndoor(e.target.checked)}
              style={{ accentColor: 'var(--accent)', width: 16, height: 16 }}
            />
          </label>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 6 }}>
            <span style={{ fontSize: 11, color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <MapPin size={12} />
              {lang === 'en' ? 'Instant local map preview' : 'Natychmiastowy podgląd na mapie'}
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="pill-btn" onClick={onClose}>
                {t.close}
              </button>
              <button type="submit" className="pill-btn accent" disabled={submitting || done}>
                {done ? (
                  <>
                    <Check size={13} />
                    <span>{t.submitSuccessBtn}</span>
                  </>
                ) : (
                  <span>{t.submitActionBtn}</span>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
