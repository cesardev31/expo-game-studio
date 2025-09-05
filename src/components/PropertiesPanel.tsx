import type { GameObject } from '../App';

interface PropertiesPanelProps {
  selectedObject: GameObject | null;
  onObjectChange: (object: GameObject) => void;
}

export function PropertiesPanel({ selectedObject, onObjectChange }: PropertiesPanelProps) {
  if (!selectedObject) {
    return (
      <div className="properties-panel">
        <div className="panel-header">
          <h3>Properties</h3>
        </div>
        <div className="empty-state">
          <p>No object selected</p>
          <p>Click on an object in the scene to edit its properties</p>
        </div>
      </div>
    );
  }

  const handleChange = (field: keyof GameObject, value: any) => {
    onObjectChange({
      ...selectedObject,
      [field]: value
    });
  };

  return (
    <div className="properties-panel">
      <div className="panel-header">
        <h3>Properties</h3>
        <span className="object-type">{selectedObject.type}</span>
      </div>

      <div className="property-group">
        <label>Name</label>
        <input
          type="text"
          value={selectedObject.name}
          onChange={(e) => handleChange('name', e.target.value)}
        />
      </div>

      <div className="property-group">
        <h4>Transform</h4>
        <div className="property-row">
          <div className="property-field">
            <label>X</label>
            <input
              type="number"
              value={selectedObject.x}
              onChange={(e) => handleChange('x', parseFloat(e.target.value) || 0)}
            />
          </div>
          <div className="property-field">
            <label>Y</label>
            <input
              type="number"
              value={selectedObject.y}
              onChange={(e) => handleChange('y', parseFloat(e.target.value) || 0)}
            />
          </div>
        </div>
        <div className="property-row">
          <div className="property-field">
            <label>Width</label>
            <input
              type="number"
              value={selectedObject.width}
              onChange={(e) => handleChange('width', parseFloat(e.target.value) || 1)}
            />
          </div>
          <div className="property-field">
            <label>Height</label>
            <input
              type="number"
              value={selectedObject.height}
              onChange={(e) => handleChange('height', parseFloat(e.target.value) || 1)}
            />
          </div>
        </div>
      </div>

      <div className="property-group">
        <label>Type</label>
        <select
          value={selectedObject.type}
          onChange={(e) => handleChange('type', e.target.value as GameObject['type'])}
        >
          <option value="sprite">Sprite</option>
          <option value="physics">Physics Body</option>
          <option value="ui">UI Element</option>
        </select>
      </div>

      {selectedObject.type === 'sprite' && (
        <div className="property-group">
          <label>Asset ID</label>
          <input
            type="text"
            value={selectedObject.assetId || ''}
            onChange={(e) => handleChange('assetId', e.target.value)}
            placeholder="Select an asset..."
          />
        </div>
      )}

      <div className="property-actions">
        <button className="delete-btn">Delete Object</button>
        <button className="duplicate-btn">Duplicate</button>
      </div>
    </div>
  );
}
