'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StarIcon } from '@/components/ui/Icons';
import { usePropertyReviews } from '@/lib/query';
import { Spinner } from '@/components/ui/Spinner';

interface ReviewsSectionProps {
  propertyId: string;
  ratingAvg: number | null;
  reviewCount: number;
}

export function ReviewsSection({ propertyId, ratingAvg, reviewCount }: ReviewsSectionProps) {
  const { data: reviews, isLoading } = usePropertyReviews(propertyId);
  const [showAll, setShowAll] = useState(false);

  const displayed = showAll ? reviews : reviews?.slice(0, 6);

  return (
    <section>
      <div className="flex items-center gap-2 mb-6">
        <StarIcon className="h-6 w-6 text-yellow-500" />
        <h2 className="font-display text-2xl font-bold text-surface-900">
          {ratingAvg ? `${ratingAvg.toFixed(1)}` : '—'} · {reviewCount} avis
        </h2>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-8">
          <Spinner />
        </div>
      ) : !reviews || reviews.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-surface-500">Aucun avis pour le moment.</p>
        </Card>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 gap-6">
            {displayed?.map((review) => (
              <div key={review.id} className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-brand-100 flex items-center justify-center text-sm font-semibold text-brand-600">
                    {review.authorId.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-surface-900">Utilisateur</p>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <StarIcon
                          key={i}
                          className={cn(
                            'h-3 w-3',
                            i < review.overallRating ? 'text-yellow-500' : 'text-surface-300',
                          )}
                        />
                      ))}
                    </div>
                  </div>
                  <span className="text-xs text-surface-400 ml-auto">
                    {new Date(review.createdAt).toLocaleDateString('fr-FR', {
                      year: 'numeric',
                      month: 'long',
                    })}
                  </span>
                </div>
                <p className="text-sm text-surface-600 leading-relaxed">
                  {review.comment}
                </p>
                {review.hostReply && (
                  <div className="ml-8 pl-3 border-l-2 border-surface-300">
                    <p className="text-xs font-medium text-surface-500">Réponse de l&apos;hôte</p>
                    <p className="text-sm text-surface-600 mt-1">{review.hostReply}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
          {reviews.length > 6 && !showAll && (
            <div className="text-center mt-6">
              <Button variant="outline" onClick={() => setShowAll(true)}>
                Voir tous les avis ({reviews.length})
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}
