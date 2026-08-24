'use client';

import { useState } from 'react';
import { Share2, Heart, BarChart3, Copy, Check } from 'lucide-react';
import { toast } from 'react-hot-toast';

interface ShareActionsProps {
  propertyTitle: string;
  propertyUrl: string;
  propertyId: string;
}

export function ShareActions({ propertyTitle, propertyUrl, propertyId }: ShareActionsProps) {
  const [isSaved, setIsSaved] = useState(false);
  const [isCompared, setIsCompared] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(propertyUrl);
      setCopied(true);
      toast.success('Link copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Copy is unavailable in this browser');
    }
  };

  const shareData = {
    title: propertyTitle,
    url: propertyUrl,
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // User cancelled
      }
    }
  };

  const updateSavedState = async () => {
    const nextValue = !isSaved;
    const response = await fetch('/api/admin/saved-properties', {
      method: nextValue ? 'POST' : 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ listing_id: propertyId }),
    });
    if (response.status === 401) {
      window.location.assign(`/auth/login?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    if (!response.ok && response.status !== 409) throw new Error('Unable to update saved property');
    setIsSaved(nextValue);
    toast.success(nextValue ? 'Property saved' : 'Property removed from favorites');
  };

  const addToComparison = async () => {
    const response = await fetch('/api/admin/property-comparison', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ listing_id: propertyId }),
    });
    if (response.status === 401) {
      window.location.assign(`/auth/login?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    if (!response.ok && response.status !== 409) throw new Error('Unable to add property to comparison');
    setIsCompared(true);
    toast.success(response.status === 409 ? 'Property is already in comparison' : 'Property added to comparison');
  };

  return (
    <div id="property-actions" className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2">
<button
            type="button"
            onClick={copyLink}
            className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-primary hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            aria-label="Copy property link"
          >
           {copied ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />}
           Copy Link
         </button>

<button
            type="button"
            onClick={handleNativeShare}
            className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-primary hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            aria-label="Share property"
          >
           <Share2 size={16} />
           Share
         </button>
      </div>

<div className="flex items-center gap-1">
         <span className="text-sm text-muted-foreground mr-2">Share:</span>
         <a
           href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(propertyUrl)}`}
           target="_blank"
           rel="noopener noreferrer"
           className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1877F2]/10 text-[#1877F2] hover:bg-[#1877F2]/20 transition-colors"
           aria-label="Share on Facebook"
         >
           f
         </a>
         <a
           href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(propertyUrl)}&text=${encodeURIComponent(propertyTitle)}`}
           target="_blank"
           rel="noopener noreferrer"
           className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1DA1F2]/10 text-[#1DA1F2] hover:bg-[#1DA1F2]/20 transition-colors"
           aria-label="Share on Twitter"
         >
           t
         </a>
         <a
           href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(propertyUrl)}`}
           target="_blank"
           rel="noopener noreferrer"
           className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0A66C2]/10 text-[#0A66C2] hover:bg-[#0A66C2]/20 transition-colors"
           aria-label="Share on LinkedIn"
         >
           in
         </a>
       </div>

<div className="ml-auto flex items-center gap-2">
<button
            type="button"
            onClick={() => void updateSavedState().catch(() => toast.error('Unable to update saved property'))}
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              isSaved ? 'bg-accent text-primary-dark' : 'border border-border text-primary'
            }`}
            aria-label={isSaved ? 'Remove from favorites' : 'Save to favorites'}
          >
           <Heart size={16} fill={isSaved ? 'currentColor' : 'none'} />
           {isSaved ? 'Saved' : 'Save'}
         </button>

<button
            type="button"
            className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium text-primary hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            onClick={() => void addToComparison().catch(() => toast.error('Unable to add property to comparison'))}
            aria-label={isCompared ? 'Property added to comparison' : 'Compare property'}
          >
           <BarChart3 size={16} />
           {isCompared ? 'Added' : 'Compare'}
         </button>
       </div>
    </div>
  );
}
