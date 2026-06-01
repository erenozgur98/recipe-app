import { HashRouter, Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { WeeklyPlanner } from './pages/WeeklyPlanner';
import { GroceryList } from './pages/GroceryList';
import { RecipesBrowser } from './pages/RecipesBrowser';

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<WeeklyPlanner />} />
          <Route path="grocery" element={<GroceryList />} />
          <Route path="recipes" element={<RecipesBrowser />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}

export default App;
