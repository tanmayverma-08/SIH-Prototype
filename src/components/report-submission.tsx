"use client";

import React, { useState, useEffect, useMemo } from 'react';

type DisasterType = 'flooding' | 'storm' | 'earthquake' | 'landslide' | 'tsunami' | 'wildfire' | 'other';
type Severity = 'low' | 'medium' | 'high' | 'critical';

interface FormData {
  name: string;
  contact: string;
  location: string;
  disasterType: DisasterType | '';
  severity: Severity | '';
  description: string;
}

interface MediaFile extends File {
  id: string;
}

const disasterTypes: { value: DisasterType; label: string }[] = [
  { value: 'flooding', label: 'Flooding' },
  { value: 'storm', label: 'Storm' },
  { value: 'earthquake', label: 'Earthquake' },
  { value: 'landslide', label: 'Landslide' },
  { value: 'tsunami', label: 'Tsunami' },
  { value: 'wildfire', label: 'Wildfire' },
  { value: 'other', label: 'Other' },
];

const severityLevels: { value: Severity; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

export const ReportSubmission: React.FC = () => {
  const [formData, setFormData] = useState<FormData>({
    name: '',
    contact: '',
    location: '',
    disasterType: '',
    severity: '',
    description: '',
  });

  const [errors, setErrors] = useState<Partial<Record<keyof FormData | 'media', string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [media, setMedia] = useState<MediaFile[]>([]);
  const [mediaError, setMediaError] = useState<string>('');

  const removeMedia = (id: string) => {
    setMedia(prev => prev.filter(f => f.id !== id));
  };

  useEffect(() => {
    const urls = media.map(f => URL.createObjectURL(f));
    return () => urls.forEach(u => URL.revokeObjectURL(u));
  }, [media]);

  const totalSize = useMemo(() => media.reduce((t, f) => t + f.size, 0), [media]);
  const hasMediaFiles = media.length > 0;

  const validateForm = (data: FormData, currentMedia: MediaFile[]): boolean => {
    const newErrors: Partial<Record<keyof FormData | 'media', string>> = {};
    
    if (!data.location.trim()) newErrors.location = 'Location is required';
    if (!data.disasterType) newErrors.disasterType = 'Disaster type is required';
    if (!data.severity) newErrors.severity = 'Severity is required';
    if (data.description.trim().length < 20) newErrors.description = 'Description must be at least 20 characters';
    
    setErrors(newErrors);
    return !Object.keys(newErrors).length;
  };

  const onFileChange = (files: FileList | null) => {
    setMediaError('');
    if (!files || !files.length) return;

    const newFiles = Array.from(files).slice(0, 10 - media.length).map((f) => {
      (f as MediaFile).id = f.name + f.size + Date.now();
      return f as MediaFile;
    });

    const next = [...media, ...newFiles];
    const total = next.reduce((t, f) => t + f.size, 0);
    if (next.length > 10) return setMediaError('Max 10 files allowed');
    if (total > 120 * 1024 * 1024) return setMediaError('Total size exceeds 120MB');
    if (newFiles.some(f => f.size > 25 * 1024 * 1024)) return setMediaError('Each file must be under 25MB');

    setMedia(next);
  };

  const onDragOver: React.DragEventHandler<HTMLDivElement> = (e) => {
    e.preventDefault();
  };

  const onDrop: React.DragEventHandler<HTMLDivElement> = (e) => {
    e.preventDefault();
    onFileChange(e.dataTransfer.files);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMediaError('');
    setShowSuccess(false);

    if (!validateForm(formData, media)) {
      const firstError = Object.entries(errors)[0];
      document.getElementById(firstError?.[0])?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setIsSubmitting(true);
    await new Promise(r => setTimeout(r, 1000)); // Simulate API call
    setIsSubmitting(false);

    setFormData({
      name: '',
      contact: '',
      location: '',
      disasterType: '',
      severity: '',
      description: '',
    });
    setMedia([]);
    setErrors({});
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 4000);
  };

  const handleChange: React.ChangeEventHandler<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement> = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors(p => ({ ...p, [e.target.name]: '' }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {showSuccess && (
        <div className="bg-brand/10 border border-brand text-foreground px-4 py-3 rounded-md">
          Report submitted successfully.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="name" className="block mb-1 font-medium text-foreground">Name (optional)</label>
          <input
            id="name"
            name="name"
            type="text"
            value={formData.name}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-border bg-secondary text-foreground placeholder:text-muted-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <div>
          <label htmlFor="contact" className="block mb-1 font-medium text-foreground">Contact (optional)</label>
          <input
            id="contact"
            name="contact"
            type="text"
            value={formData.contact}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-border bg-secondary text-foreground placeholder:text-muted-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      <div>
        <label htmlFor="location" className="block mb-1 font-medium text-foreground">Location *</label>
        <input
          id="location"
          name="location"
          type="text"
          required
          value={formData.location}
          onChange={handleChange}
          aria-invalid={!!errors.location}
          className={`
            w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2
            ${errors.location ? 'border-destructive' : 'border-border'}
            bg-secondary text-foreground placeholder:text-muted-foreground focus:ring-primary
          `}
        />
        <p className="text-xs text-muted-foreground mt-1">E.g., nearest landmark or GPS.</p>
        {errors.location && <p className="text-sm text-destructive mt-1">{errors.location}</p>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="disasterType" className="block mb-1 font-medium text-foreground">Disaster Type *</label>
          <select
            id="disasterType"
            name="disasterType"
            required
            value={formData.disasterType}
            onChange={handleChange}
            aria-invalid={!!errors.disasterType}
            className={`
              w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2
              ${errors.disasterType ? 'border-destructive' : 'border-border'}
              bg-secondary text-foreground focus:ring-primary
            `}
          >
            <option value="" disabled>Select type</option>
            {disasterTypes.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          {errors.disasterType && <p className="text-sm text-destructive mt-1">{errors.disasterType}</p>}
        </div>

        <div>
          <label htmlFor="severity" className="block mb-1 font-medium text-foreground">Severity *</label>
          <select
            id="severity"
            name="severity"
            required
            value={formData.severity}
            onChange={handleChange}
            aria-invalid={!!errors.severity}
            className={`
              w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2
              ${errors.severity ? 'border-destructive' : 'border-border'}
              bg-secondary text-foreground focus:ring-primary
            `}
          >
            <option value="" disabled>Select level</option>
            {severityLevels.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          {errors.severity && <p className="text-sm text-destructive mt-1">{errors.severity}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="description" className="block mb-1 font-medium text-foreground">Description *</label>
        <textarea
          id="description"
          name="description"
          required
          minLength={20}
          value={formData.description}
          onChange={handleChange}
          aria-invalid={!!errors.description}
          className={`
            w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2
            ${errors.description ? 'border-destructive' : 'border-border'}
            bg-secondary text-foreground placeholder:text-muted-foreground focus:ring-primary
          `}
          rows={4}
          placeholder="Provide a detailed description of the situation..."
        />
        <p className="text-xs text-muted-foreground mt-1">Minimum 20 characters</p>
        {errors.description && <p className="text-sm text-destructive mt-1">{errors.description}</p>}
      </div>

      <div>
        <label className="block mb-1 font-medium text-foreground">Media (optional)</label>
        <div
          onDragOver={onDragOver}
          onDrop={onDrop}
          className={`
            border-2 border-dashed rounded-md p-4 text-center text-sm text-muted-foreground
            ${hasMediaFiles ? 'border-border' : 'border-muted-foreground/60'}
          `}
        >
          {!hasMediaFiles && (
            <>
              <p>Drag & drop or <label className="text-primary underline cursor-pointer">
          <input
            accept="image/*,video/*,audio/*,.pdf"
            multiple
            onChange={e => onFileChange(e.target.files)}
            type="file"
            className="hidden"
          />
                browse
              </label> to upload</p>
              <p className="text-xs mt-1 max-w-[500px] mx-auto">Images, videos, audio, PDF – max 25MB each, max 10 files, total ≤120MB.</p>
            </>
          )}

          {hasMediaFiles && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-left">
              {media.map(f => (
                <div key={f.id} className="rounded-md overflow-hidden border border-border bg-secondary relative group">
                  {f.type.startsWith('image/') ? (
                    <img src={URL.createObjectURL(f)} alt={f.name} className="w-full h-24 object-cover" />
                  ) : (
                    <div className="h-24 flex items-center justify-center">
                      <div className="bg-muted text-xs text-muted-foreground px-2 py-1 rounded">{f.type}</div>
                    </div>
                  )}
                  <div className="p-2">
                    <p className="text-xs text-foreground truncate">{f.name}</p>
                    <p className="text-[11px] text-muted-foreground">{Math.round(f.size/1024)} KB</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeMedia(f.id)}
                    className="absolute top-1 right-1 text-destructive bg-background/80 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    Remove
                  </button>
                </div>
              ))}
              {media.length < 10 && (
                <label className="rounded-md border-2 border-dashed border-muted-foreground/60 flex flex-col items-center justify-center text-xs text-muted-foreground cursor-pointer">
                  <input
                    type="file"
                    multiple
                    accept="image/*,video/*,audio/*,.pdf"
                    onChange={e => onFileChange(e.target.files)}
                    className="hidden"
                  />
                  + Add more
                </label>
              )}
            </div>
          )}
        </div>
        {mediaError && <p className="text-sm text-destructive mt-1">{mediaError}</p>}
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="
          bg-primary text-primary-foreground hover:bg-primary/90 transition-colors
          px-6 py-2 rounded-md font-medium
          disabled:opacity-50
        "
      >
        {isSubmitting ? 'Submitting…' : 'Submit Report'}
      </button>
    </form>
  );
};