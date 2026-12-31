<?php

namespace Database\Seeders;

use App\Models\User;
use App\Support\AccessControl;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Spatie\Permission\Models\Role;

class UpgradeWriterToMemberSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $this->command->info('Starting upgrade of writers to member role...');
        
        // Get the member role
        $memberRole = Role::where('name', AccessControl::ROLE_MEMBER)->first();
        if (!$memberRole) {
            $this->command->error('Member role not found. Please run the migration first.');
            return;
        }
        
        // Find users who only have the writer role
        $writerRole = Role::where('name', AccessControl::ROLE_AUTHOR)->first();
        if (!$writerRole) {
            $this->command->error('Writer role not found.');
            return;
        }
        
        // Get users who have only the writer role
        $usersToUpgrade = User::whereHas('roles', function ($query) use ($writerRole) {
            $query->where('roles.id', $writerRole->id);
        })->whereDoesntHave('roles', function ($query) {
            $query->whereIn('roles.name', [
                AccessControl::ROLE_ADMIN,
                AccessControl::ROLE_EDITOR,
            ]);
        })->get();
        
        $upgradedCount = 0;
        $exceptions = [];
        
        foreach ($usersToUpgrade as $user) {
            // Check if user has any unusual role combinations
            $userRoles = $user->roles->pluck('name')->toArray();
            $hasUnusualRoles = array_diff($userRoles, [AccessControl::ROLE_AUTHOR]);
            
            if (!empty($hasUnusualRoles)) {
                $exceptions[] = [
                    'user_id' => $user->id,
                    'user_name' => $user->name,
                    'user_email' => $user->email,
                    'current_roles' => $userRoles,
                    'reason' => 'User has unusual role combination'
                ];
                continue;
            }
            
            // Upgrade user to member role
            $user->syncRoles([AccessControl::ROLE_MEMBER]);
            $upgradedCount++;
            
            $this->command->line("Upgraded user {$user->id} ({$user->email}) to member role");
        }
        
        // Log exceptions
        if (!empty($exceptions)) {
            Log::warning('Writer to member upgrade exceptions', ['exceptions' => $exceptions]);
            $this->command->warn('Found ' . count($exceptions) . ' exceptions that were not upgraded:');
            foreach ($exceptions as $exception) {
                $this->command->warn("- User {$exception['user_id']} ({$exception['user_email']}): {$exception['reason']}");
            }
        }
        
        $this->command->info("Successfully upgraded {$upgradedCount} users to member role");
        $this->command->info('Upgrade completed.');
    }
}