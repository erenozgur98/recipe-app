import { HashRouter, Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { DataGate } from './components/DataGate';
import { WeeklyPlanner } from './pages/WeeklyPlanner';
import { GroceryList } from './pages/GroceryList';
import { RecipesBrowser } from './pages/RecipesBrowser';
import { Pantry } from './pages/Pantry';
import { AppDataProvider } from './hooks/useAppData';

function App() {
  return (
    <AppDataProvider>
      <DataGate>
        <HashRouter>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<WeeklyPlanner />} />
              <Route path="grocery" element={<GroceryList />} />
              <Route path="pantry" element={<Pantry />} />
              <Route path="recipes" element={<RecipesBrowser />} />
            </Route>
          </Routes>
        </HashRouter>
      </DataGate>
    </AppDataProvider>
  );
}

export default App;
