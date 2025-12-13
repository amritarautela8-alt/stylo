import { useState, useEffect } from 'react';
import { DollarSign, Heart, Calendar, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { wardrobeStorage } from '@/services/storage';
import type { WardrobeItem } from '@/types/types';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';

const ResalePage = () => {
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [forSaleItems, setForSaleItems] = useState<WardrobeItem[]>([]);
  const [forDonationItems, setForDonationItems] = useState<WardrobeItem[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    loadItems();
  }, []);

  const loadItems = () => {
    const allItems = wardrobeStorage.getAll();
    setItems(allItems.filter(item => !item.forSale && !item.forDonation));
    setForSaleItems(allItems.filter(item => item.forSale));
    setForDonationItems(allItems.filter(item => item.forDonation));
  };

  const markForSale = (id: string) => {
    try {
      wardrobeStorage.update(id, { forSale: true, forDonation: false });
      loadItems();
      toast({
        title: 'Marked for Sale',
        description: 'Item has been added to your selling list'
      });
    } catch (error) {
      toast({
        title: 'Update Failed',
        description: 'Failed to update item',
        variant: 'destructive'
      });
    }
  };

  const markForDonation = (id: string) => {
    try {
      wardrobeStorage.update(id, { forDonation: true, forSale: false });
      loadItems();
      toast({
        title: 'Marked for Donation',
        description: 'Item has been added to your donation list'
      });
    } catch (error) {
      toast({
        title: 'Update Failed',
        description: 'Failed to update item',
        variant: 'destructive'
      });
    }
  };

  const removeFromList = (id: string) => {
    try {
      wardrobeStorage.update(id, { forSale: false, forDonation: false });
      loadItems();
      toast({
        title: 'Removed from List',
        description: 'Item has been moved back to your wardrobe'
      });
    } catch (error) {
      toast({
        title: 'Update Failed',
        description: 'Failed to update item',
        variant: 'destructive'
      });
    }
  };

  const getTimeSinceUpload = (uploadedAt: string) => {
    const days = Math.floor((Date.now() - new Date(uploadedAt).getTime()) / (1000 * 60 * 60 * 24));
    if (days === 0) return 'Today';
    if (days === 1) return '1 day ago';
    return `${days} days ago`;
  };

  const ItemCard = ({ item, showActions = true }: { item: WardrobeItem; showActions?: boolean }) => (
    <Card className="overflow-hidden">
      <div className="aspect-square relative bg-muted">
        <img
          src={item.imageData}
          alt={item.name}
          className="w-full h-full object-cover"
        />
      </div>
      <CardContent className="p-4">
        <h3 className="font-semibold text-foreground mb-2">{item.name}</h3>
        <div className="flex items-center gap-2 mb-3">
          <Badge variant="secondary" className="text-xs">
            {item.category}
          </Badge>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Calendar className="w-3 h-3" />
            {getTimeSinceUpload(item.uploadedAt)}
          </div>
        </div>
        
        {showActions && (
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              className="flex-1"
              onClick={() => markForSale(item.id)}
            >
              <DollarSign className="w-3 h-3 mr-1" />
              Sell
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="flex-1"
              onClick={() => markForDonation(item.id)}
            >
              <Heart className="w-3 h-3 mr-1" />
              Donate
            </Button>
          </div>
        )}
        
        {!showActions && (
          <Button
            size="sm"
            variant="outline"
            className="w-full"
            onClick={() => removeFromList(item.id)}
          >
            Remove from List
          </Button>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="min-h-screen bg-background p-4 xl:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl xl:text-4xl font-bold text-foreground mb-2">Resale & Donation</h1>
          <p className="text-muted-foreground">Give your unused items a second life</p>
        </div>

        <Tabs defaultValue="wardrobe" className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="wardrobe">
              Wardrobe ({items.length})
            </TabsTrigger>
            <TabsTrigger value="selling">
              For Sale ({forSaleItems.length})
            </TabsTrigger>
            <TabsTrigger value="donation">
              Donate ({forDonationItems.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="wardrobe" className="space-y-4">
            <Alert>
              <AlertDescription>
                Select items you haven't worn in a while to sell or donate. Help reduce waste and give your clothes a new home!
              </AlertDescription>
            </Alert>

            {items.length === 0 ? (
              <Card className="p-12">
                <div className="text-center">
                  <p className="text-muted-foreground">
                    All items are either marked for sale or donation
                  </p>
                </div>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {items.map((item) => (
                  <ItemCard key={item.id} item={item} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="selling" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-primary" />
                  Selling Platforms
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Button variant="outline" className="justify-between" asChild>
                    <a href="https://www.ebay.com" target="_blank" rel="noopener noreferrer">
                      eBay
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </Button>
                  <Button variant="outline" className="justify-between" asChild>
                    <a href="https://www.depop.com" target="_blank" rel="noopener noreferrer">
                      Depop
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </Button>
                  <Button variant="outline" className="justify-between" asChild>
                    <a href="https://www.vinted.com" target="_blank" rel="noopener noreferrer">
                      Vinted
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {forSaleItems.length === 0 ? (
              <Card className="p-12">
                <div className="text-center">
                  <DollarSign className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-xl font-semibold mb-2">No Items for Sale</h3>
                  <p className="text-muted-foreground">
                    Mark items from your wardrobe to start selling
                  </p>
                </div>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {forSaleItems.map((item) => (
                  <ItemCard key={item.id} item={item} showActions={false} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="donation" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="w-5 h-5 text-accent" />
                  Donation Organizations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Button variant="outline" className="justify-between" asChild>
                    <a href="https://www.goodwill.org" target="_blank" rel="noopener noreferrer">
                      Goodwill
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </Button>
                  <Button variant="outline" className="justify-between" asChild>
                    <a href="https://www.salvationarmyusa.org" target="_blank" rel="noopener noreferrer">
                      Salvation Army
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </Button>
                  <Button variant="outline" className="justify-between" asChild>
                    <a href="https://www.redcross.org" target="_blank" rel="noopener noreferrer">
                      Red Cross
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {forDonationItems.length === 0 ? (
              <Card className="p-12">
                <div className="text-center">
                  <Heart className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-xl font-semibold mb-2">No Items for Donation</h3>
                  <p className="text-muted-foreground">
                    Mark items from your wardrobe to donate
                  </p>
                </div>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {forDonationItems.map((item) => (
                  <ItemCard key={item.id} item={item} showActions={false} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default ResalePage;
