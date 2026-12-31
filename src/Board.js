import React from 'react';
import Dragula from 'dragula';
import 'dragula/dist/dragula.css';
import Swimlane from './Swimlane';
import './Board.css';

export default class Board extends React.Component {
  constructor(props) {
    super(props);
    // Every shipping request starts in the backlog.
    const clients = this.getClients().map(client => ({ ...client, status: 'backlog' }));
    this.state = {
      clients: {
        backlog: clients,
        inProgress: [],
        complete: [],
      }
    }
    this.swimlanes = {
      backlog: React.createRef(),
      inProgress: React.createRef(),
      complete: React.createRef(),
    }
  }
  componentDidMount() {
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
    this.drake.destroy();
  }

  getLaneName(element) {
    return Object.keys(this.swimlanes).find(lane => this.swimlanes[lane].current === element);
  }

  moveCard(id, targetLane, beforeId) {
    const statuses = { backlog: 'backlog', inProgress: 'in-progress', complete: 'complete' };

    this.setState(({ clients }) => {
      const lanes = {};
      let movedClient;
      Object.keys(clients).forEach(lane => {
        lanes[lane] = clients[lane].filter(client => {
          if (client.id !== id) return true;
          movedClient = client;
          return false;
        });
      });

      const index = lanes[targetLane].findIndex(client => client.id === beforeId);
      lanes[targetLane].splice(
        index === -1 ? lanes[targetLane].length : index,
        0,
        { ...movedClient, status: statuses[targetLane] }
      );
      return { clients: lanes };
    });
  }

  getClients() {
    return [
      ['1','Stark, White and Abbott','Cloned Optimal Architecture', 'in-progress'],
      ['2','Wiza LLC','Exclusive Bandwidth-Monitored Implementation', 'complete'],
      ['3','Nolan LLC','Vision-Oriented 4Thgeneration Graphicaluserinterface', 'backlog'],
      ['4','Thompson PLC','Streamlined Regional Knowledgeuser', 'in-progress'],
      ['5','Walker-Williamson','Team-Oriented 6Thgeneration Matrix', 'in-progress'],
      ['6','Boehm and Sons','Automated Systematic Paradigm', 'backlog'],
      ['7','Runolfsson, Hegmann and Block','Integrated Transitional Strategy', 'backlog'],
      ['8','Schumm-Labadie','Operative Heuristic Challenge', 'backlog'],
      ['9','Kohler Group','Re-Contextualized Multi-Tasking Attitude', 'backlog'],
      ['10','Romaguera Inc','Managed Foreground Toolset', 'backlog'],
      ['11','Reilly-King','Future-Proofed Interactive Toolset', 'complete'],
      ['12','Emard, Champlin and Runolfsdottir','Devolved Needs-Based Capability', 'backlog'],
      ['13','Fritsch, Cronin and Wolff','Open-Source 3Rdgeneration Website', 'complete'],
      ['14','Borer LLC','Profit-Focused Incremental Orchestration', 'backlog'],
      ['15','Emmerich-Ankunding','User-Centric Stable Extranet', 'in-progress'],
      ['16','Willms-Abbott','Progressive Bandwidth-Monitored Access', 'in-progress'],
      ['17','Brekke PLC','Intuitive User-Facing Customerloyalty', 'complete'],
      ['18','Bins, Toy and Klocko','Integrated Assymetric Software', 'backlog'],
      ['19','Hodkiewicz-Hayes','Programmable Systematic Securedline', 'backlog'],
      ['20','Murphy, Lang and Ferry','Organized Explicit Access', 'backlog'],
    ].map(companyDetails => ({
      id: companyDetails[0],
      name: companyDetails[1],
      description: companyDetails[2],
      status: companyDetails[3],
    }));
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