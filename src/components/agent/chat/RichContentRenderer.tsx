import React from 'react';
import { Button } from '@/components/ui/button';
import { ExtractedContent } from '@/config/richContentConfig';
import { SchedulingWidget } from './content/SchedulingWidget';
import { IframeContent } from './content/IframeContent';
import { LinkPreview } from './content/LinkPreview';
import { InlineLink } from './content/InlineLink';

interface RichContentRendererProps {
  content: ExtractedContent;
  onButtonClick?: (text: string, attributes?: Record<string, string>) => void;
  brandColor?: string;
}

/**
 * Renders the appropriate component based on the content type
 */
export const RichContentRenderer: React.FC<RichContentRendererProps> = ({
  content,
  onButtonClick,
  brandColor = "#060520"
}) => {
  // Switch based on content type
  switch (content.type) {
    case 'BUTTON':
      // Check if it's a link button with target attribute
      if (content.attributes?.target === 'blank' || content.attributes?.target === 'link') {
        return (
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.open(content.attributes?.url, '_blank')}
            className="mt-2 text-white hover:bg-opacity-90"
            style={{
              backgroundColor: brandColor,
              borderColor: brandColor
            }}
          >
            {content.content}
          </Button>
        );
      }
      
      // Regular button
      return (
        <Button
          variant="outline"
          size="sm"
          onClick={() => onButtonClick?.(content.content, content.attributes)}
          className="mt-2 border border-gray-200 bg-white text-gray-700 hover:bg-gray-100"
          style={{
            borderColor: `${brandColor}50`,
            color: brandColor
          }}
        >
          {content.content}
        </Button>
      );

    case 'SCHEDULING':
      console.log('Rendering scheduling widget with attributes:', content.attributes);
      return (
        <SchedulingWidget
          url={content.attributes?.url || ''}
          height={content.attributes?.height ? parseInt(content.attributes.height) : 600}
          provider={
            content.attributes?.provider === 'google' ? 'google' :
            content.attributes?.provider === 'other' ? 'other' : 'calendly'
          }
        />
      );

    case 'IFRAME':
      return (
        <IframeContent
          src={content.attributes?.src || ''}
          height={content.attributes?.height ? parseInt(content.attributes.height) : 500}
          width={content.attributes?.width || '100%'}
        />
      );

    case 'LINK':
      return (
        <LinkPreview
          url={content.attributes?.url || ''}
          title={content.attributes?.title || content.content}
          brandColor={brandColor}
        />
      );

    case 'HYPERLINK':
      return (
        <InlineLink
          url={content.attributes?.url || ''}
          text={content.content}
          brandColor={brandColor}
        />
      );

    // We don't handle FOLLOWUP here since it's managed separately
    default:
      // Return null if we don't know how to render this content type
      return null;
  }
}; 