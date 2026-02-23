import React from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';

/**
 * Reusable component to display document status counts with color-coded badges
 * @param {Object} props
 * @param {number} props.pending - Count of pending documents
 * @param {number} props.approved - Count of approved documents
 * @param {number} props.rejected - Count of rejected documents
 * @param {string} props.size - Size variant: 'sm' | 'md' | 'lg'
 * @param {string} props.layout - Layout variant: 'horizontal' | 'vertical'
 */
export const DocumentStatusBadges = ({
    pending = 0,
    approved = 0,
    rejected = 0,
    size = 'sm',
    layout = 'horizontal'
}) => {
    const sizeClasses = {
        sm: {
            icon: 'h-3 w-3',
            text: 'text-xs',
            gap: 'gap-0.5',
            padding: 'px-1.5 py-0.5'
        },
        md: {
            icon: 'h-4 w-4',
            text: 'text-sm',
            gap: 'gap-1',
            padding: 'px-2 py-1'
        },
        lg: {
            icon: 'h-5 w-5',
            text: 'text-base',
            gap: 'gap-1.5',
            padding: 'px-3 py-1.5'
        }
    };

    const classes = sizeClasses[size];
    const containerClass = layout === 'vertical' ? 'flex flex-col gap-1' : 'flex items-center gap-2';

    return (
        <div className={containerClass}>
            {/* Pending Badge */}
            <div className={`flex items-center ${classes.gap} ${classes.padding} rounded-md bg-yellow-50 border border-yellow-300`}>
                <Clock className={`${classes.icon} text-yellow-600`} />
                <span className={`${classes.text} font-medium text-yellow-700`}>{pending}</span>
            </div>

            {/* Approved Badge */}
            <div className={`flex items-center ${classes.gap} ${classes.padding} rounded-md bg-green-50 border border-green-200`}>
                <CheckCircle2 className={`${classes.icon} text-green-600`} />
                <span className={`${classes.text} font-medium text-green-700`}>{approved}</span>
            </div>

            {/* Rejected Badge */}
            <div className={`flex items-center ${classes.gap} ${classes.padding} rounded-md bg-red-50 border border-red-300`}>
                <XCircle className={`${classes.icon} text-red-700`} />
                <span className={`${classes.text} font-bold text-red-800`}>{rejected}</span>
            </div>
        </div>
    );
};

/**
 * Compact version showing only colored counts without icons
 */
export const DocumentStatusCompact = ({ pending = 0, approved = 0, rejected = 0 }) => {
    return (
        <div className="flex items-center gap-1.5 text-xs">
            <span className="font-medium text-yellow-600" title="Pending">{pending}</span>
            <span className="text-gray-300">|</span>
            <span className="font-medium text-green-700" title="Approved">{approved}</span>
            <span className="text-gray-300">|</span>
            <span className="font-bold text-red-700" title="Rejected">{rejected}</span>
        </div>
    );
};

export default DocumentStatusBadges;
