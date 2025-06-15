import React, { useState, useRef, useCallback } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ReactMarkdown from 'react-markdown';
import { 
  Bold, 
  Italic, 
  List, 
  ListOrdered, 
  Link, 
  Eye, 
  Edit3 
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface RichTextEditorProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
  minHeight?: string;
  disabled?: boolean;
}

export const RichTextEditor = React.forwardRef<HTMLTextAreaElement, RichTextEditorProps>(
  ({ value = '', onChange, placeholder, className, minHeight = 'min-h-32', disabled }, ref) => {
    const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    // Get the actual ref to use (either passed ref or internal ref)
    const actualRef = (ref as React.RefObject<HTMLTextAreaElement>) || textareaRef;

    const insertText = useCallback((before: string, after: string = '', placeholder: string = '') => {
      const textarea = actualRef.current;
      if (!textarea) return;

      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const selectedText = value.substring(start, end);
      const textToInsert = selectedText || placeholder;
      
      const newText = value.substring(0, start) + before + textToInsert + after + value.substring(end);
      
      onChange?.(newText);
      
      // Set cursor position after the inserted text
      setTimeout(() => {
        const newCursorPos = start + before.length + textToInsert.length;
        textarea.setSelectionRange(newCursorPos, newCursorPos);
        textarea.focus();
      }, 0);
    }, [value, onChange, actualRef]);

    const formatBold = () => insertText('**', '**', 'bold text');
    const formatItalic = () => insertText('*', '*', 'italic text');
    const formatBulletList = () => insertText('\n- ', '', 'list item');
    const formatNumberedList = () => insertText('\n1. ', '', 'list item');
    const formatLink = () => insertText('[', '](url)', 'link text');

    const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      onChange?.(e.target.value);
    };

    return (
      <div className={cn('border border-[#eaecf0] rounded-md overflow-hidden', className)}>
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'edit' | 'preview')}>
          {/* Toolbar */}
          <div className="flex items-center justify-between border-b border-[#eaecf0] bg-gray-50 px-3 py-2">
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={formatBold}
                disabled={disabled}
                className="h-8 w-8 p-0 hover:bg-gray-200"
                title="Bold"
              >
                <Bold className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={formatItalic}
                disabled={disabled}
                className="h-8 w-8 p-0 hover:bg-gray-200"
                title="Italic"
              >
                <Italic className="h-4 w-4" />
              </Button>
              <div className="w-px h-4 bg-gray-300 mx-1" />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={formatBulletList}
                disabled={disabled}
                className="h-8 w-8 p-0 hover:bg-gray-200"
                title="Bullet List"
              >
                <List className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={formatNumberedList}
                disabled={disabled}
                className="h-8 w-8 p-0 hover:bg-gray-200"
                title="Numbered List"
              >
                <ListOrdered className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={formatLink}
                disabled={disabled}
                className="h-8 w-8 p-0 hover:bg-gray-200"
                title="Link"
              >
                <Link className="h-4 w-4" />
              </Button>
            </div>
            
            <TabsList className="h-8 bg-white">
              <TabsTrigger value="edit" className="h-6 px-3 text-xs">
                <Edit3 className="h-3 w-3 mr-1" />
                Edit
              </TabsTrigger>
              <TabsTrigger value="preview" className="h-6 px-3 text-xs">
                <Eye className="h-3 w-3 mr-1" />
                Preview
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Content */}
          <TabsContent value="edit" className="m-0">
            <Textarea
              ref={actualRef}
              value={value}
              onChange={handleTextareaChange}
              placeholder={placeholder}
              disabled={disabled}
              className={cn(
                minHeight,
                'border-0 rounded-none focus:ring-0 focus:border-0 resize-none',
                'focus-visible:outline-none focus-visible:shadow-none'
              )}
            />
          </TabsContent>

          <TabsContent value="preview" className="m-0">
            <div className={cn(
              minHeight,
              'p-3 prose prose-sm max-w-none overflow-auto',
              'prose-headings:text-gray-900 prose-p:text-gray-700 prose-strong:text-gray-900',
              'prose-ul:text-gray-700 prose-ol:text-gray-700 prose-li:text-gray-700',
              'prose-a:text-blue-600 prose-a:no-underline hover:prose-a:underline'
            )}>
              {value ? (
                <ReactMarkdown>{value}</ReactMarkdown>
              ) : (
                <p className="text-gray-500 italic">Nothing to preview...</p>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    );
  }
);

RichTextEditor.displayName = 'RichTextEditor'; 