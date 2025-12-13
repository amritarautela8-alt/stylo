import { useState, useEffect } from 'react';
import { Sparkles, MapPin, ThermometerSun, Wind, Droplets } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { wardrobeStorage, outfitStorage } from '@/services/storage';
import { generateOutfitSuggestion } from '@/services/aiService';
import { getCurrentWeather, getUserLocation, checkOutfitWeatherSuitability } from '@/services/weatherService';
import type { WardrobeItem, WeatherData } from '@/types/types';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';

const StylingPage = () => {
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [occasion, setOccasion] = useState('casual outing');
  const [generating, setGenerating] = useState(false);
  const [suggestion, setSuggestion] = useState('');
  const [stylingImageUrl, setStylingImageUrl] = useState('');
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherCheck, setWeatherCheck] = useState<{ suitable: boolean; recommendation: string } | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadItems();
    loadWeather();
  }, []);

  const loadItems = () => {
    const loadedItems = wardrobeStorage.getAll();
    setItems(loadedItems);
  };

  const loadWeather = async () => {
    try {
      const location = await getUserLocation();
      const weatherData = await getCurrentWeather(location.lat, location.lon);
      setWeather(weatherData);
    } catch (error) {
      console.error('Failed to load weather:', error);
    }
  };

  const toggleItemSelection = (id: string) => {
    setSelectedItems(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleQuickSuggestion = async () => {
    if (items.length < 2) {
      toast({
        title: 'Not Enough Items',
        description: 'Add at least 2 items to your wardrobe first',
        variant: 'destructive'
      });
      return;
    }

    setGenerating(true);
    setSuggestion('');
    setStylingImageUrl('');
    setWeatherCheck(null);

    try {
      const topItems = items.filter(item => item.category === 'top');
      const bottomItems = items.filter(item => item.category === 'bottom');
      const dressItems = items.filter(item => item.category === 'dress');
      const outerwearItems = items.filter(item => item.category === 'outerwear');
      const shoesItems = items.filter(item => item.category === 'shoes');

      let autoSelectedItems: WardrobeItem[] = [];

      if (weather && weather.temp < 15 && outerwearItems.length > 0) {
        autoSelectedItems.push(outerwearItems[Math.floor(Math.random() * outerwearItems.length)]);
      }

      if (dressItems.length > 0 && Math.random() > 0.5) {
        autoSelectedItems.push(dressItems[Math.floor(Math.random() * dressItems.length)]);
      } else {
        if (topItems.length > 0) {
          autoSelectedItems.push(topItems[Math.floor(Math.random() * topItems.length)]);
        }
        if (bottomItems.length > 0) {
          autoSelectedItems.push(bottomItems[Math.floor(Math.random() * bottomItems.length)]);
        }
      }

      if (shoesItems.length > 0) {
        autoSelectedItems.push(shoesItems[Math.floor(Math.random() * shoesItems.length)]);
      }

      if (autoSelectedItems.length < 2) {
        const remainingItems = items.filter(item => !autoSelectedItems.includes(item));
        while (autoSelectedItems.length < 2 && remainingItems.length > 0) {
          const randomIndex = Math.floor(Math.random() * remainingItems.length);
          autoSelectedItems.push(remainingItems[randomIndex]);
          remainingItems.splice(randomIndex, 1);
        }
      }

      setSelectedItems(autoSelectedItems.map(item => item.id));

      const itemsData = autoSelectedItems.map(item => ({
        category: item.category,
        colors: item.colors,
        imageData: item.imageData
      }));

      const aiSuggestion = await generateOutfitSuggestion(itemsData, 'today');
      setSuggestion(aiSuggestion);

      const stylingImages = [
        'https://miaoda-site-img.s3cdn.medo.dev/images/304dfc0b-d488-464a-a652-d2a42bccd04e.jpg',
        'https://miaoda-site-img.s3cdn.medo.dev/images/4ee5970f-5966-42e1-a917-572844458393.jpg',
        'https://miaoda-site-img.s3cdn.medo.dev/images/0fc0e6bf-da94-47f0-8f98-54278be3eaff.jpg',
        'https://miaoda-site-img.s3cdn.medo.dev/images/9ed676bb-bd92-4e07-919f-6bc282c99143.jpg'
      ];
      const randomImage = stylingImages[Math.floor(Math.random() * stylingImages.length)];
      setStylingImageUrl(randomImage);

      if (weather) {
        const categories = autoSelectedItems.map(item => item.category);
        const suitability = checkOutfitWeatherSuitability(categories, weather);
        setWeatherCheck(suitability);
      }

      const outfit = {
        id: `outfit_${Date.now()}`,
        items: autoSelectedItems,
        occasion: 'Quick Suggestion',
        weatherSuitability: weatherCheck?.recommendation || 'Not checked',
        aiSuggestion,
        createdAt: new Date().toISOString()
      };
      
      outfitStorage.add(outfit);

      toast({
        title: 'Outfit Suggested!',
        description: 'Here\'s what you should wear today'
      });
    } catch (error) {
      console.error('Error generating quick suggestion:', error);
      toast({
        title: 'Generation Failed',
        description: 'Failed to generate outfit suggestion',
        variant: 'destructive'
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateOutfit = async () => {
    if (selectedItems.length < 2) {
      toast({
        title: 'Select More Items',
        description: 'Please select at least 2 items to create an outfit',
        variant: 'destructive'
      });
      return;
    }

    setGenerating(true);
    setSuggestion('');
    setStylingImageUrl('');
    setWeatherCheck(null);

    try {
      const selectedWardrobeItems = items.filter(item => selectedItems.includes(item.id));
      
      const itemsData = selectedWardrobeItems.map(item => ({
        category: item.category,
        colors: item.colors,
        imageData: item.imageData
      }));

      const aiSuggestion = await generateOutfitSuggestion(itemsData, occasion);
      setSuggestion(aiSuggestion);

      const stylingImages = [
        'https://miaoda-site-img.s3cdn.medo.dev/images/304dfc0b-d488-464a-a652-d2a42bccd04e.jpg',
        'https://miaoda-site-img.s3cdn.medo.dev/images/4ee5970f-5966-42e1-a917-572844458393.jpg',
        'https://miaoda-site-img.s3cdn.medo.dev/images/0fc0e6bf-da94-47f0-8f98-54278be3eaff.jpg',
        'https://miaoda-site-img.s3cdn.medo.dev/images/9ed676bb-bd92-4e07-919f-6bc282c99143.jpg'
      ];
      const randomImage = stylingImages[Math.floor(Math.random() * stylingImages.length)];
      setStylingImageUrl(randomImage);

      if (weather) {
        const categories = selectedWardrobeItems.map(item => item.category);
        const suitability = checkOutfitWeatherSuitability(categories, weather);
        setWeatherCheck(suitability);
      }

      const outfit = {
        id: `outfit_${Date.now()}`,
        items: selectedWardrobeItems,
        occasion,
        weatherSuitability: weatherCheck?.recommendation || 'Not checked',
        aiSuggestion,
        createdAt: new Date().toISOString()
      };
      
      outfitStorage.add(outfit);

      toast({
        title: 'Outfit Created',
        description: 'Your styled outfit has been saved'
      });
    } catch (error) {
      console.error('Error generating outfit:', error);
      toast({
        title: 'Generation Failed',
        description: 'Failed to generate outfit suggestion',
        variant: 'destructive'
      });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 xl:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl xl:text-4xl font-bold text-foreground mb-2">AI Styling Assistant</h1>
          <p className="text-muted-foreground">Select items and let AI create the perfect outfit</p>
        </div>

        <Card className="mb-6 bg-gradient-to-r from-primary/20 to-accent/20 border-primary/30">
          <CardContent className="pt-6">
            <div className="flex flex-col xl:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">What Should I Wear Today?</h3>
                  <p className="text-sm text-muted-foreground">Get an instant AI-powered outfit suggestion</p>
                </div>
              </div>
              <Button
                size="lg"
                onClick={handleQuickSuggestion}
                disabled={generating || items.length < 2}
                className="w-full xl:w-auto"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                {generating ? 'Creating Outfit...' : 'Suggest Outfit'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {weather && (
          <Card className="mb-6 bg-accent/20">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-accent-foreground" />
                  <span className="font-medium">Current Weather</span>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-1">
                    <ThermometerSun className="w-4 h-4" />
                    <span>{weather.temp}°C</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Wind className="w-4 h-4" />
                    <span>{weather.windSpeed} m/s</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Droplets className="w-4 h-4" />
                    <span>{weather.humidity}%</span>
                  </div>
                  <Badge variant="secondary">{weather.description}</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Select Items from Your Wardrobe</CardTitle>
              </CardHeader>
              <CardContent>
                {items.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-muted-foreground">
                      No items in your wardrobe yet. Add some items first!
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className={`relative cursor-pointer rounded-lg overflow-hidden border-2 transition-all ${
                          selectedItems.includes(item.id)
                            ? 'border-primary shadow-lg'
                            : 'border-border hover:border-primary/50'
                        }`}
                        onClick={() => toggleItemSelection(item.id)}
                      >
                        <div className="aspect-square bg-muted">
                          <img
                            src={item.imageData}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="absolute top-2 right-2">
                          <Checkbox
                            checked={selectedItems.includes(item.id)}
                            onCheckedChange={() => toggleItemSelection(item.id)}
                            className="bg-background"
                          />
                        </div>
                        <div className="p-2 bg-card">
                          <p className="text-sm font-medium truncate">{item.name}</p>
                          <Badge variant="outline" className="text-xs mt-1">
                            {item.category}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Styling Options</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="occasion">Occasion</Label>
                  <Input
                    id="occasion"
                    placeholder="e.g., casual outing, office meeting"
                    value={occasion}
                    onChange={(e) => setOccasion(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Selected Items</Label>
                  <div className="text-2xl font-bold text-primary">
                    {selectedItems.length}
                  </div>
                </div>

                <Button
                  onClick={handleGenerateOutfit}
                  disabled={generating || selectedItems.length < 2}
                  className="w-full"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  {generating ? 'Generating...' : 'Generate Outfit'}
                </Button>
              </CardContent>
            </Card>

            {suggestion && (
              <>
                <Card className="bg-gradient-to-br from-primary/10 to-accent/10 border-primary/20">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-primary" />
                      Your Styled Outfit
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="bg-background/80 backdrop-blur-sm rounded-lg p-4">
                      <div className="grid grid-cols-2 gap-3">
                        {items.filter(item => selectedItems.includes(item.id)).map((item) => (
                          <div key={item.id} className="relative rounded-lg overflow-hidden border-2 border-primary/30 shadow-lg hover:shadow-xl transition-shadow">
                            <div className="aspect-square bg-muted">
                              <img
                                src={item.imageData}
                                alt={item.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-3">
                              <p className="text-white text-sm font-semibold drop-shadow-lg">{item.name}</p>
                              <Badge variant="secondary" className="text-xs mt-1">
                                {item.category}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    {stylingImageUrl && (
                      <div className="bg-background/60 backdrop-blur-sm rounded-lg overflow-hidden border border-border">
                        <div className="relative aspect-[4/3]">
                          <img
                            src={stylingImageUrl}
                            alt="Styling inspiration"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-3 left-3">
                            <Badge className="bg-primary/90 backdrop-blur-sm">
                              <Sparkles className="w-3 h-3 mr-1" />
                              Styling Inspiration
                            </Badge>
                          </div>
                        </div>
                        <div className="p-4">
                          <p className="text-sm text-muted-foreground leading-relaxed">{suggestion}</p>
                        </div>
                      </div>
                    )}
                    
                    {weatherCheck && (
                      <Alert variant={weatherCheck.suitable ? 'default' : 'destructive'} className="border-2">
                        <ThermometerSun className="w-4 h-4" />
                        <AlertDescription className="font-medium">
                          {weatherCheck.recommendation}
                        </AlertDescription>
                      </Alert>
                    )}
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StylingPage;
