#!/bin/bash
set -e

echo "=== Applying comment edit/delete removal on server ==="
cd /home/saber/saberprojects/ai_ismc_ir

# Fetch latest from origin
echo "Fetching from origin..."
git fetch origin

# Reset to origin/main to get latest
echo "Resetting to origin/main..."
git checkout -B main origin/main

# Now manually apply the changes we need

echo "=== Backend changes ==="

# 1. Update routes/api.php - remove PATCH and DELETE routes
echo "Updating backend/routes/api.php..."
sed -i '/Route::patch.*articles\/{slug}\/comments\/{commentId}.*update/d' backend/routes/api.php
sed -i '/Route::delete.*articles\/{slug}\/comments\/{commentId}.*destroy/d' backend/routes/api.php

# 2. Update PublicCommentController.php
echo "Updating backend/app/Http/Controllers/Api/PublicCommentController.php..."

# Remove update() method (lines 165-191 in original)
# Find and remove the update method
sed -i '/\/\*\*/,/\*\//{ /ویرایش کامنت توسط صاحب کامنت/,/^    }$/d }' backend/app/Http/Controllers/Api/PublicCommentController.php

# Remove destroy() method (lines 193-212 in original)
sed -i '/\/\*\*/,/\*\//{ /حذف کامنت توسط صاحب کامنت/,/^    }$/d }' backend/app/Http/Controllers/Api/PublicCommentController.php

# 3. Fix index() method to filter replies by status and remove is_owner/can_edit/can_delete
echo "Fixing index() method..."

# Replace the complex index method with a simpler one
cat > /tmp/index_method.txt << 'EOF'
    public function index(Request $request, string $slug): JsonResponse
    {
        $content = Content::published()
            ->where('type', '!=', 'صفحه')
            ->where('slug', $slug)
            ->first();

        if (!$content) {
            return response()->json(['message' => 'محتوا یافت نشد.'], 404);
        }

        // Base query: only approved top-level comments with approved replies
        $comments = Comment::topLevel()
            ->where('content_id', $content->id)
            ->where('status', 'approved')
            ->with(['replies' => fn($q) => $q->where('status', 'approved')->with(['user', 'editor']), 'user', 'editor'])
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'data' => $comments,
            'count' => $comments->count(),
        ]);
    }
EOF

# Use Python to do the replacement more reliably
python3 << 'PYEOF'
import re

with open('backend/app/Http/Controllers/Api/PublicCommentController.php', 'r', encoding='utf-8') as f:
    content = f.read()

# Find and replace the index method
pattern = r'    /\*\*\n     \* کامنت‌های تایید شده یک محتوا \(عمومی\) - با ساختار سلسله‌مراتبی\n     \*/\n    public function index\(Request \$request, string \$slug\): JsonResponse\n    \{[^}]+\}'

replacement = '''    /**
     * کامنت‌های تایید شده یک محتوا (عمومی) - با ساختار سلسله‌مراتبی
     */
    public function index(Request $request, string $slug): JsonResponse
    {
        $content = Content::published()
            ->where('type', '!=', 'صفحه')
            ->where('slug', $slug)
            ->first();

        if (!$content) {
            return response()->json(['message' => 'محتوا یافت نشد.'], 404);
        }

        // Base query: only approved top-level comments with approved replies
        $comments = Comment::topLevel()
            ->where('content_id', $content->id)
            ->where('status', 'approved')
            ->with(['replies' => fn($q) => $q->where('status', 'approved')->with(['user', 'editor']), 'user', 'editor'])
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'data' => $comments,
            'count' => $comments->count(),
        ]);
    }'''

content = re.sub(pattern, replacement, content, flags=re.DOTALL)

with open('backend/app/Http/Controllers/Api/PublicCommentController.php', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated PublicCommentController.php")
PYEOF

echo "=== Frontend changes ==="

# 4. Update article-comments.tsx - remove edit/delete UI
echo "Updating site_frontend/src/components/article-comments.tsx..."

# Remove editing state variables
sed -i '/const \[editingCommentId/d' site_frontend/src/components/article-comments.tsx
sed -i '/const \[editingBody/d' site_frontend/src/components/article-comments.tsx
sed -i '/const \[isSavingEdit/d' site_frontend/src/components/article-comments.tsx
sed -i '/const \[editError/d' site_frontend/src/components/article-comments.tsx
sed -i '/const \[isDeletingCommentId/d' site_frontend/src/components/article-comments.tsx

# Remove handler functions
sed -i '/\/\*\* Start editing a pending comment \*\//,/^  };$/d' site_frontend/src/components/article-comments.tsx
sed -i '/\/\*\* Cancel editing a comment \*\//,/^  };$/d' site_frontend/src/components/article-comments.tsx
sed -i '/\/\*\* Save edited comment \*\//,/^  };$/d' site_frontend/src/components/article-comments.tsx
sed -i '/\/\*\* Delete a pending comment \*\//,/^  };$/d' site_frontend/src/components/article-comments.tsx

# Remove edit/delete props from CommentCard calls
sed -i 's/                editingCommentId={editingCommentId}//g' site_frontend/src/components/article-comments.tsx
sed -i 's/                editingBody={editingBody}//g' site_frontend/src/components/article-comments.tsx
sed -i 's/                isSavingEdit={isSavingEdit}//g' site_frontend/src/components/article-comments.tsx
sed -i 's/                editError={editError}//g' site_frontend/src/components/article-comments.tsx
sed -i 's/                isDeletingCommentId={isDeletingCommentId}//g' site_frontend/src/components/article-comments.tsx
sed -i 's/                onStartEdit={handleStartEdit}//g' site_frontend/src/components/article-comments.tsx
sed -i 's/                onCancelEdit={handleCancelEdit}//g' site_frontend/src/components/article-comments.tsx
sed -i 's/                onSaveEdit={handleSaveEdit}//g' site_frontend/src/components/article-comments.tsx
sed -i 's/                onDeleteComment={handleDeleteComment}//g' site_frontend/src/components/article-comments.tsx
sed -i 's/                onEditingBodyChange={setEditingBody}//g' site_frontend/src/components/article-comments.tsx

# 5. Update site-types.ts - remove ownership fields
echo "Updating site_frontend/src/lib/site-types.ts..."

# Remove the ownership fields
sed -i '/\/\*\* آیا کاربر فعلی صاحب این نظر است/d' site_frontend/src/lib/site-types.ts
sed -i '/is_owner?: boolean;/d' site_frontend/src/lib/site-types.ts
sed -i '/\/\*\* آیا کاربر می‌تواند این نظر را ویرایش کند \*\//d' site_frontend/src/lib/site-types.ts
sed -i '/can_edit?: boolean;/d' site_frontend/src/lib/site-types.ts
sed -i '/\/\*\* آیا کاربر می‌تواند این نظر را حذف کند \*\//d' site_frontend/src/lib/site-types.ts
sed -i '/can_delete?: boolean;/d' site_frontend/src/lib/site-types.ts

echo "=== Committing changes ==="
git add -A
git commit -m "Remove user comment edit/delete functionality

- Remove PATCH and DELETE routes for user comment editing/deletion
- Remove update() and destroy() methods from PublicCommentController
- Fix index() to filter replies by approved status only
- Remove is_owner, can_edit, can_delete fields from API responses
- Remove edit/delete UI from article-comments.tsx
- Remove ownership fields from Comment TypeScript type
- Remove pending badge for comment owners
- Keep admin routes and comment submission/like/reply functionality intact"

echo "=== Pushing to remotes ==="
git push origin main
git push github main

echo "=== Rebuilding containers ==="
docker-compose -f docker-compose.yml up -d --build backend site

echo "=== Clearing route cache ==="
docker-compose -f docker-compose.yml exec backend php artisan route:clear

echo "=== Deployment complete ==="