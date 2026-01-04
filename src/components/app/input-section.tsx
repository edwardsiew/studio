'use client'

import type { Dispatch, SetStateAction } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Loader } from "@/components/ui/loader";
import { BookText, Table as TableIcon } from 'lucide-react';

interface InputSectionProps {
  inputText: string;
  setInputText: Dispatch<SetStateAction<string>>;
  handleGenerateTable: () => void;
  isLoadingTable: boolean;
}

export function InputSection({
  inputText,
  setInputText,
  handleGenerateTable,
  isLoadingTable,
}: InputSectionProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="bg-accent/30 p-2 rounded-md">
            <BookText className="w-6 h-6 text-accent-foreground" />
          </div>
          <div>
            <CardTitle>Step 1 - Input text </CardTitle>
            <CardDescription>Paste your text you have hard time understanding.</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Textarea
          placeholder="Enter a paragraph, an article, or any text here..."
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          className="min-h-[150px] text-base"
        />
        <Button onClick={handleGenerateTable} disabled={isLoadingTable}>
          {isLoadingTable ? <Loader className="mr-2" /> : <TableIcon className="mr-2" />}
          Generate EZ Concept Table
        </Button>
      </CardContent>
    </Card>
  )
}
