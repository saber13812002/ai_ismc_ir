import React from 'react';
import { Globe } from 'lucide-react';

interface SerpPreviewProps {
  title: string;
  description: string;
  slug: string;
  siteName?: string;
}

export default function SerpPreview({ title, description, slug, siteName = 'shahrbano.com' }: SerpPreviewProps) {
  const displayTitle = title || 'عنوان محتوا';
  const displayDescription = description || 'توضیحات متا برای نمایش در نتایج جستجو';
  const displayUrl = `https://${siteName}/${slug || 'slug'}`;

  return (
    <div className="border-2 border-blue-100 dark:border-blue-900/30 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow bg-white dark:bg-gray-800">
      <div className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 mb-3">
        <Globe className="h-4 w-4" />
        <span>پیش‌نمایش نتایج جستجو (SERP)</span>
      </div>
      <div className="space-y-2">
        <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
          <Globe className="h-3 w-3" />
          <span className="truncate">{displayUrl}</span>
        </div>
        <a
          href="#"
          className="block text-lg font-medium text-blue-600 dark:text-blue-400 hover:underline line-clamp-2 leading-tight"
          style={{ fontFamily: 'Arial, sans-serif' }}
        >
          {displayTitle}
        </a>
        <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed line-clamp-3">
          {displayDescription}
        </p>
        <div className="flex flex-wrap gap-4 pt-2 text-xs text-gray-400 dark:text-gray-500 border-t border-gray-100 dark:border-gray-700 mt-2">
          <span>عنوان: {displayTitle.length} کاراکتر</span>
          <span>توضیحات: {displayDescription.length} کاراکتر</span>
          <span className={displayTitle.length > 60 ? 'text-red-500' : 'text-green-500'}>
            {displayTitle.length > 60 ? '⚠️ طول عنوان بیشتر از حد توصیه شده (۶۰ کاراکتر)' : '✅ طول عنوان مناسب'}
          </span>
          <span className={displayDescription.length > 160 ? 'text-red-500' : 'text-green-500'}>
            {displayDescription.length > 160 ? '⚠️ طول توضیحات بیشتر از حد توصیه شده (۱۶۰ کاراکتر)' : '✅ طول توضیحات مناسب'}
          </span>
        </div>
      </div>
    </div>
  );
}
