/**
 * Document Status Badges - Quick Reference Guide
 * 
 * This file provides examples of how to use the DocumentStatusBadges components
 * throughout the DMS application.
 */

// ============================================================================
// IMPORT
// ============================================================================

import { DocumentStatusBadges, DocumentStatusCompact } from '../common/DocumentStatusBadges';

// ============================================================================
// USAGE EXAMPLES
// ============================================================================

// Example 1: Compact version in a list/table
// Use this when space is limited (e.g., in organization lists, tables)
function OrganizationListItem({ org }) {
    return (
        <div className="flex items-center justify-between p-2">
            <span>{org.name}</span>
            <DocumentStatusCompact
                pending={org.pending_count || 0}
                approved={org.approved_count || 0}
                rejected={org.rejected_count || 0}
            />
        </div>
    );
}

// Example 2: Full version in a dialog/modal (horizontal layout)
// Use this when you have more space and want clear labels
function OrganizationDetailsDialog({ org }) {
    return (
        <div className="space-y-4">
            <h3>Document Status</h3>
            <DocumentStatusBadges
                pending={org.pending_count || 0}
                approved={org.approved_count || 0}
                rejected={org.rejected_count || 0}
                size="md"
                layout="horizontal"
            />
        </div>
    );
}

// Example 3: Full version with vertical layout
// Use this in sidebars or narrow containers
function DocumentStatusSidebar({ stats }) {
    return (
        <div className="w-48">
            <h4 className="mb-2">Status Overview</h4>
            <DocumentStatusBadges
                pending={stats.pending}
                approved={stats.approved}
                rejected={stats.rejected}
                size="sm"
                layout="vertical"
            />
        </div>
    );
}

// Example 4: Large badges for dashboard cards
function DashboardCard({ documentStats }) {
    return (
        <div className="p-6">
            <h2 className="text-2xl mb-4">Document Overview</h2>
            <DocumentStatusBadges
                pending={documentStats.pending_count}
                approved={documentStats.approved_count}
                rejected={documentStats.rejected_count}
                size="lg"
                layout="horizontal"
            />
        </div>
    );
}

// ============================================================================
// COMPONENT PROPS
// ============================================================================

/**
 * DocumentStatusBadges Props:
 * 
 * @param {number} pending - Count of pending documents (default: 0)
 * @param {number} approved - Count of approved documents (default: 0)
 * @param {number} rejected - Count of rejected documents (default: 0)
 * @param {string} size - Size variant: 'sm' | 'md' | 'lg' (default: 'sm')
 * @param {string} layout - Layout variant: 'horizontal' | 'vertical' (default: 'horizontal')
 */

/**
 * DocumentStatusCompact Props:
 * 
 * @param {number} pending - Count of pending documents (default: 0)
 * @param {number} approved - Count of approved documents (default: 0)
 * @param {number} rejected - Count of rejected documents (default: 0)
 */

// ============================================================================
// STYLING CUSTOMIZATION
// ============================================================================

// The components use Tailwind CSS classes. To customize:
// 1. Modify the component file directly for global changes
// 2. Wrap in a container with custom classes for local changes

function CustomStyledBadges({ pending, approved, rejected }) {
    return (
        <div className="custom-container bg-gray-50 p-4 rounded-lg">
            <DocumentStatusBadges
                pending={pending}
                approved={approved}
                rejected={rejected}
                size="md"
                layout="horizontal"
            />
        </div>
    );
}

// ============================================================================
// INTEGRATION WITH BACKEND DATA
// ============================================================================

// The backend now returns these fields for each organization:
// - pending_count
// - approved_count
// - rejected_count

// Example API response:
const exampleOrgData = {
    organization_id: "123",
    organization_name: "Example Corp",
    total_files_without_rejection: 60,
    pending_count: 12,
    approved_count: 45,
    rejected_count: 3,
    // ... other fields
};

// Use directly from API response:
function OrganizationCard({ org }) {
    return (
        <div>
            <h3>{org.organization_name}</h3>
            <p>Total Files: {org.total_files_without_rejection}</p>
            <DocumentStatusCompact
                pending={org.pending_count}
                approved={org.approved_count}
                rejected={org.rejected_count}
            />
        </div>
    );
}

// ============================================================================
// BEST PRACTICES
// ============================================================================

/**
 * 1. Always provide default values (|| 0) to handle undefined/null cases
 * 2. Use DocumentStatusCompact for lists and tables
 * 3. Use DocumentStatusBadges for detail views and dialogs
 * 4. Choose size based on context:
 *    - 'sm': Lists, compact views
 *    - 'md': Dialogs, detail views
 *    - 'lg': Dashboard cards, emphasis
 * 5. Choose layout based on available space:
 *    - 'horizontal': Wide containers
 *    - 'vertical': Narrow containers, sidebars
 */

export default {
    DocumentStatusBadges,
    DocumentStatusCompact
};
