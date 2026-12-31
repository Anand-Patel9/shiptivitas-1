import React from 'react';
import Dragula from 'dragula';
import 'dragula/dist/dragula.css';
import Swimlane from './Swimlane';
import './Board.css';

const API_URL = 'http://localhost:3001/api/v1/clients';
const STATUSES = { backlog: 'backlog', inProgress: 'in-progress', complete: 'complete' };

// Turn the flat list from the API into swimlanes, ordered by priority
function toLanes(clients) {
  const lanes = {};
  Object.keys(STATUSES).forEach(lane => {
    lanes[lane] = clients
      .filter(client => client.status === STATUSES[lane])
      .sort((a, b) => a.priority - b.priority)
      // Dragula reads ids back from the DOM as strings
      .map(client => ({ ...client, id: String(client.id) }));
  });
  return lanes;
}

export default class Board extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      clients: toLanes([]),
      error: null,
    }
    // Saves are sent one at a time, in the order the cards were moved
    this.saveQueue = Promise.resolve();
    this.swimlanes = {
      backlog: React.createRef(),
      inProgress: React.createRef(),
      complete: React.createRef(),
    }
  }
  componentDidMount() {
    this.isActive = true;
    this.loadClients();

    const containers = Object.keys(this.swimlanes).map(lane => this.swimlanes[lane].current);
    this.drake = Dragula(containers, { revertOnSpill: true });

    // Remember where the card started, so the DOM can be put back before React re-renders.
    this.drake.on('drag', card => {
      this.originalNextSibling = card.nextSibling;
    });

    this.drake.on('drop', (card, target, source, sibling) => {
      const id = card.dataset.id;
      const targetLane = this.getLaneName(target);
      const beforeId = sibling ? sibling.dataset.id : null;

      // Dragula has moved the node itself. Undo that and let React make the move from state.
      source.insertBefore(card, this.originalNextSibling);
      this.moveCard(id, targetLane, beforeId);
    });
  }

  componentWillUnmount() {
    this.isActive = false;
    this.drake.destroy();
  }

  getLaneName(element) {
    return Object.keys(this.swimlanes).find(lane => this.swimlanes[lane].current === element);
  }

  request(url, options) {
    return fetch(url, options).then(response => {
      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }
      return response.json();
    });
  }

  loadClients() {
    // Waits for any pending saves, so it never shows out-of-date positions
    this.saveQueue = this.saveQueue
      .then(() => this.request(API_URL))
      .then(clients => {
        if (this.isActive) this.setState({ clients: toLanes(clients) });
      })
      .catch(() => {
        if (this.isActive) {
          this.setState({ error: 'Could not load shipping requests. Start the API server, then refresh.' });
        }
      });
  }

  moveCard(id, targetLane, beforeId) {
    const lanes = {};
    let movedClient;
    Object.keys(this.state.clients).forEach(lane => {
      lanes[lane] = this.state.clients[lane].filter(client => {
        if (client.id !== id) return true;
        movedClient = client;
        return false;
      });
    });

    const found = lanes[targetLane].findIndex(client => client.id === beforeId);
    const index = found === -1 ? lanes[targetLane].length : found;
    const status = STATUSES[targetLane];
    lanes[targetLane].splice(index, 0, { ...movedClient, status });

    // Show the move straight away, then save it
    this.setState({ clients: lanes, error: null });
    this.saveClient(id, status, index + 1);
  }

  saveClient(id, status, priority) {
    this.saveQueue = this.saveQueue
      .then(() => this.request(`${API_URL}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, priority }),
      }))
      .catch(() => {
        if (!this.isActive) return;
        this.setState({ error: 'Could not save that move. The board shows the last saved order.' });
        // Put the board back to what the database holds
        this.loadClients();
      });
  }

  renderSwimlane(name, clients, ref) {
    return (
      <Swimlane name={name} clients={clients} dragulaRef={ref}/>
    );
  }

  render() {
    return (
      <div className="Board">
        <div className="container-fluid">
          {this.state.error && (
            <div className="alert alert-danger" role="alert">{this.state.error}</div>
          )}
          <div className="row">
            <div className="col-md-4">
              {this.renderSwimlane('Backlog', this.state.clients.backlog, this.swimlanes.backlog)}
            </div>
            <div className="col-md-4">
              {this.renderSwimlane('In Progress', this.state.clients.inProgress, this.swimlanes.inProgress)}
            </div>
            <div className="col-md-4">
              {this.renderSwimlane('Complete', this.state.clients.complete, this.swimlanes.complete)}
            </div>
          </div>
        </div>
      </div>
    );
  }
}