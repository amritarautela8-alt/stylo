import { useState, useRef, useEffect } from 'react';
import { Upload, Trash2, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { wardrobeStorage } from '@/services/storage';
import { compressImage, getImageSizeKB } from '@/services/imageCompression';
import { analyzeClothingColors } from '@/services/aiService';
import type { WardrobeItem } from '@/types/types';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

const WardrobePage = () => {
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState<WardrobeItem['category']>('top');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadItems();
  }, []);

  const loadItems = () => {
    const loadedItems = wardrobeStorage.getAll();
    setItems(loadedItems);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (!newItemName.trim()) {
      toast({
        title: 'Name Required',
        description: 'Please enter a name for the clothing item',
        variant: 'destructive'
      });
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    try {
      const file = files[0];
      
      setUploadProgress(20);
      const compressedImage = await compressImage(file, 1024);
      const sizeKB = getImageSizeKB(compressedImage);
      
      setUploadProgress(50);
      const colors = await analyzeClothingColors(compressedImage);
      
      setUploadProgress(80);
      const newItem: WardrobeItem = {
        id: `item_${Date.now()}`,
        name: newItemName,
        category: newItemCategory,
        imageData: compressedImage,
        colors,
        uploadedAt: new Date().toISOString()
      };

      wardrobeStorage.add(newItem);
      loadItems();
      
      setUploadProgress(100);
      toast({
        title: 'Item Added Successfully',
        description: `${newItemName} has been added to your wardrobe. Image compressed to ${sizeKB.toFixed(1)}KB.`
      });

      setNewItemName('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: 'Upload Failed',
        description: error instanceof Error ? error.message : 'Failed to upload item',
        variant: 'destructive'
      });
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDelete = (id: string) => {
    try {
      wardrobeStorage.delete(id);
      loadItems();
      toast({
        title: 'Item Deleted',
        description: 'The item has been removed from your wardrobe'
      });
    } catch (error) {
      toast({
        title: 'Delete Failed',
        description: 'Failed to delete item',
        variant: 'destructive'
      });
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 xl:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl xl:text-4xl font-bold text-foreground mb-2">My Wardrobe</h1>
          <p className="text-muted-foreground">Upload and organize your clothing items</p>
        </div>

        <Card className="mb-8">
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="itemName">Item Name</Label>
                  <Input
                    id="itemName"
                    placeholder="e.g., Blue Denim Jacket"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    disabled={uploading}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={newItemCategory}
                    onValueChange={(value) => setNewItemCategory(value as WardrobeItem['category'])}
                    disabled={uploading}
                  >
                    <SelectTrigger id="category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="top">Top</SelectItem>
                      <SelectItem value="bottom">Bottom</SelectItem>
                      <SelectItem value="dress">Dress</SelectItem>
                      <SelectItem value="outerwear">Outerwear</SelectItem>
                      <SelectItem value="shoes">Shoes</SelectItem>
                      <SelectItem value="accessory">Accessory</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="fileUpload">Upload Photo</Label>
                  <div className="flex gap-2">
                    <input
                      id="fileUpload"
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileSelect}
                      disabled={uploading}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="w-full"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      {uploading ? 'Uploading...' : 'Choose Image'}
                    </Button>
                  </div>
                </div>
              </div>

              {uploading && (
                <div className="space-y-2">
                  <Progress value={uploadProgress} />
                  <p className="text-sm text-muted-foreground text-center">
                    Processing image... {uploadProgress}%
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {items.length === 0 ? (
          <Card className="p-12">
            <div className="text-center">
              <Upload className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-xl font-semibold mb-2">No Items Yet</h3>
              <p className="text-muted-foreground">
                Start building your digital wardrobe by uploading your first clothing item
              </p>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {items.map((item) => (
              <Card key={item.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <div className="aspect-square relative bg-muted">
                  <img
                    src={item.imageData}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground mb-1">{item.name}</h3>
                      <Badge variant="secondary" className="text-xs">
                        {item.category}
                      </Badge>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(item.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  {item.colors.length > 0 && (
                    <div className="flex items-center gap-1 flex-wrap mt-2">
                      <Tag className="w-3 h-3 text-muted-foreground" />
                      {item.colors.map((color, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs">
                          {color}
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default WardrobePage;
