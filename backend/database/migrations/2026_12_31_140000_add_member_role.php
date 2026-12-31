<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\Models\Role;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Create the member role if it doesn't exist
        $memberRole = Role::firstOrCreate(['name' => 'member', 'guard_name' => 'web']);
        
        // Create a permission for members to suggest content
        DB::table('permissions')->insertOrIgnore([
            'name' => 'content.suggest',
            'guard_name' => 'web',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        
        // Assign the permission to the member role
        $permission = DB::table('permissions')->where('name', 'content.suggest')->first();
        if ($permission) {
            DB::table('role_has_permissions')->insertOrIgnore([
                'permission_id' => $permission->id,
                'role_id' => $memberRole->id,
            ]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Remove the member role and its permissions
        $memberRole = Role::where('name', 'member')->first();
        if ($memberRole) {
            DB::table('role_has_permissions')
                ->where('role_id', $memberRole->id)
                ->delete();
            $memberRole->delete();
        }
        
        // Remove the content.suggest permission
        DB::table('permissions')->where('name', 'content.suggest')->delete();
    }
};