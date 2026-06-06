import React from 'react';
import { Chip } from '@mui/material';
import { getStatusColor } from '../../utils/formatters';

interface StatusBadgeProps {
  status: string;
  size?: 'small' | 'medium';
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'small' }) => {
  const color = getStatusColor(status);

  return (
    <Chip
      label={status}
      color={color}
      size={size}
      variant="filled"
      sx={{ fontWeight: 500 }}
    />
  );
};

export default StatusBadge;
