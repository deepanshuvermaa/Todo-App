import React from 'react';
import { motion } from 'framer-motion';
import { VStack } from '@astryxdesign/core/Stack';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Spinner } from '@astryxdesign/core/Spinner';
import BrandMark from '@/components/BrandMark';

const LoadingScreen = () => {
  return (
    <div
      className="min-h-screen flex items-center justify-center"
      style={{ backgroundColor: 'var(--color-background-body, #F1F4F7)' }}
    >
      <VStack gap={4} hAlign="center" vAlign="center">
        <motion.div
          animate={{ scale: [0.96, 1.03, 0.96], opacity: [0.85, 1, 0.85] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <BrandMark size={48} />
        </motion.div>
        <VStack gap={1} hAlign="center">
          <Heading level={4} weight="semibold">
            Astryx Workspace
          </Heading>
          <div className="flex items-center gap-2">
            <Spinner size="sm" />
            <Text type="supporting" color="secondary">
              Initializing local vault...
            </Text>
          </div>
        </VStack>
      </VStack>
    </div>
  );
};

export default LoadingScreen;
