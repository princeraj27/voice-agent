"use client";

import { useState } from 'react';
import { Upload, Check, AlertCircle, FileText, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

export default function FileUploader() {
    const [uploading, setUploading] = useState(false);
    const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
    const [message, setMessage] = useState('');
    const [progress, setProgress] = useState(0);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setUploading(true);
            setStatus('idle');
            setMessage('');
            setProgress(0);

            // Simulate upload progress (since fetch doesn't give it easily)
            const interval = setInterval(() => {
                setProgress((prev) => (prev >= 90 ? 90 : prev + 10));
            }, 200);

            const formData = new FormData();
            formData.append('file', file);

            try {
                const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/upload`, {
                    method: 'POST',
                    body: formData,
                });

                if (!response.ok) {
                    throw new Error('Upload failed');
                }

                const data = await response.json();
                clearInterval(interval);
                setProgress(100);
                setStatus('success');
                setMessage(data.message || 'File uploaded successfully');
            } catch (error) {
                console.error("Upload error:", error);
                clearInterval(interval);
                setStatus('error');
                setMessage('Failed to upload file');
            } finally {
                setUploading(false);
            }
        }
    };

    return (
        <Card className="w-full max-w-md glass-card border-white/10 text-white">
            <CardHeader>
                <CardTitle className="text-xl font-light">Knowledge Base</CardTitle>
                <CardDescription className="text-gray-400">Upload documents to train the agent.</CardDescription>
            </CardHeader>
            <CardContent>
                <label className={cn(
                    "flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer transition-all duration-300",
                    status === 'error' ? "border-red-500/50 bg-red-500/10" :
                        status === 'success' ? "border-green-500/50 bg-green-500/10" :
                            "border-white/20 hover:border-blue-500/50 hover:bg-white/5"
                )}>
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        {uploading ? (
                            <Loader2 className="w-8 h-8 mb-4 animate-spin text-blue-400" />
                        ) : status === 'success' ? (
                            <Check className="w-8 h-8 mb-4 text-green-400" />
                        ) : status === 'error' ? (
                            <AlertCircle className="w-8 h-8 mb-4 text-red-400" />
                        ) : (
                            <Upload className="w-8 h-8 mb-4 text-gray-400" />
                        )}
                        <p className="mb-2 text-sm text-gray-300">
                            <span className="font-semibold">Click to upload</span> or drag and drop
                        </p>
                        <p className="text-xs text-gray-500">PDF, DOCX, TXT (MAX. 10MB)</p>
                    </div>
                    <input type="file" className="hidden" onChange={handleFileChange} disabled={uploading} />
                </label>

                {uploading && (
                    <div className="mt-4 space-y-2">
                        <div className="flex justify-between text-xs text-gray-400">
                            <span>Processing...</span>
                            <span>{progress}%</span>
                        </div>
                        <Progress value={progress} className="h-1 bg-white/10" />
                    </div>
                )}
            </CardContent>
            <CardFooter>
                {status === 'success' && (
                    <Badge variant="outline" className="w-full justify-center border-green-500/50 text-green-400 bg-green-500/10 py-1">
                        {message}
                    </Badge>
                )}
                {status === 'error' && (
                    <Badge variant="outline" className="w-full justify-center border-red-500/50 text-red-400 bg-red-500/10 py-1">
                        {message}
                    </Badge>
                )}
            </CardFooter>
        </Card>
    );
}
