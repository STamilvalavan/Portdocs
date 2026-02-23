import * as React from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import MuiChip from '@mui/material/Chip';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

import HistoryIcon from '@mui/icons-material/History';
import SearchIcon from '@mui/icons-material/Search';
import TaskIcon from '@mui/icons-material/Task';
import DocumentScannerIcon from '@mui/icons-material/DocumentScanner';
import CloudDoneIcon from '@mui/icons-material/CloudDone';

import Upload from './landing/upload.png';
import Document from './landing/dlist.png';
import Approve from './landing/approval.png';
import Status from './landing/status.png';
import Search from './landing/list.png';

const items = [
  {
    icon: <DocumentScannerIcon />,
    title: 'Document Management',
    description: [
      'Ensure authenticity with a robust verification process.',
      'Track Uploaded, Verified, Approved, Rejected.',
      'Maintain audit trails.',
    ],
    image: Document,
  },
  {
    icon: <CloudDoneIcon />,
    title: 'Effortless Upload & Categorization',
    description: [
      'Upload documents securely.',
      'Categorize by shipment or audit type.',
      'Auto-tag for fast retrieval.',
    ],
    image: Upload,
  },
  {
    icon: <SearchIcon />,
    title: 'Advanced Search & Quick Retrieval',
    description: [
      'Metadata-based search.',
      'Retrieve records instantly.',
    ],
    image: Search,
  },
  {
    icon: <TaskIcon />,
    title: 'Seamless Approval Workflow',
    description: [
      'Automated approvals.',
      'Role-based access.',
      'Real-time notifications.',
    ],
    image: Approve,
  },
  {
    icon: <HistoryIcon />,
    title: 'Version Control & Compliance Tracking',
    description: [
      'Complete version history.',
      'Regulatory compliance.',
      'Prevent unauthorized changes.',
    ],
    image: Status,
  },
];

interface ChipProps {
  selected?: boolean;
}

const Chip = styled(MuiChip)<ChipProps>(({ selected }) => ({
  borderRadius: 10,
  minHeight: 44,
  cursor: 'pointer',
  flexShrink: 0,
  alignItems: 'center',
  background: selected ? '#000000' : '#f1f5f9',
  '& .MuiChip-label': {
    fontSize: '0.75rem',
    lineHeight: 1.3,
    padding: '2px 10px',
    color: selected ? '#ffffff' : '#334155',
    whiteSpace: 'normal',
    textAlign: 'center',
  },
  '&:hover': {
    background: selected ? '#000000' : '#e2e8f0',
  },
}));

export default function Features() {
  const SLIDE_INTERVAL = 10000;
  const [index, setIndex] = React.useState(0);

  React.useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % items.length);
    }, SLIDE_INTERVAL);
    return () => clearInterval(timer);
  }, []);

  return (
    <Container
      id="features"
      sx={{
        py: { xs: 6, md: 8 },
      }}
    >
      {/* Header */}
      <Box
        sx={{
          maxWidth: 900,
          mx: 'auto',
          textAlign: 'center',
        }}
      >
        <Typography variant="h4" fontWeight={700} gutterBottom>
          Streamline Your Document Workflow with Our Powerful DMS
        </Typography>

        <Typography color="text.secondary" mb={4} sx={{ fontSize: '1.25rem' }}>
          Ensure compliance and accuracy with our secure Document Management System (DMS),
          designed for logistics audit documents. Streamline storage, verification,
          and approval while eliminating manual errors for seamless compliance.
        </Typography>
      </Box>

      {/* Slider Tabs */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          gap: 1,
          mb: 3,
          overflowX: 'auto',
          py: 0.5,
          maxWidth: '100%',
        }}
      >
        {items.map((item, i) => (
          <Chip
            key={i}
            label={item.title}
            selected={i === index}
            onClick={() => setIndex(i)}
            sx={{ scrollSnapAlign: 'start' }}
          />
        ))}
      </Box>

      {/* Slider */}
<Box
  sx={{
    maxWidth: 1100,
    mx: 'auto',          // ✅ center horizontally
    overflow: 'hidden',
  }}
>

        <Box
          sx={{
        display: 'flex',
        width: `${items.length * 100}%`,
        transform: `translateX(-${index * (100 / items.length)}%)`,
        transition: 'transform 500ms ease',
          }}
        >
          {items.map((item, i) => (
<Box
  key={i}
  sx={{
    width: `${100 / items.length}%`,
    px: 1.5,
    boxSizing: 'border-box',
    display: 'flex',            // ✅ allow centering
    justifyContent: 'center',   // ✅ center slide content horizontally
  }}
>

  {/* Row Layout: Image Left + Content Right */}
<Box
  sx={{
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',   // ✅ center inner layout
    gap: 6,
    height: 400,
    width: '100%',
    maxWidth: 1000,             // prevents over-stretching
  }}
>

    {/* Image LEFT */}
<Box
  component="img"
  src={item.image}
  alt={item.title}
  sx={{
    width: { xs: '100%', sm: 420, md: 600 },  // responsive width
    height: 'auto',
    objectFit: 'contain',
    display: 'block',
    mx: 'auto',
  }}
/>


    {/* Text RIGHT */}
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'end',
        flex: 1,
      }}
    >
      <Typography variant="h6" fontWeight={600} mb={1}>
        {item.icon} {item.title}
      </Typography>

      <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {item.description.map((text: string, idx: number) => (
          <div
            key={idx}
            style={{
              fontSize: '1rem',
              color: '#475569',
              paddingLeft: '12px',
              borderLeft: '2px solid #3b82f6',
              lineHeight: '1.4',
            }}
          >
            {text}
          </div>
        ))}
      </div>
    </Box>
  </Box>
</Box>

          ))}

        </Box>
      </Box>
    </Container>
  );
}
