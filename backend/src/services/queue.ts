interface QueueJob {
  id: string;
  nodeType: string;
  params: any;
  resolve: (value: any) => void;
  reject: (error: any) => void;
}

class GenerationQueue {
  private queue: QueueJob[] = [];
  private processing = false;
  private maxConcurrent = 3;
  private activeJobs = 0;

  async add(job: Omit<QueueJob, 'id'>): Promise<any> {
    return new Promise((resolve, reject) => {
      const queueJob: QueueJob = {
        id: `job-${Date.now()}-${Math.random()}`,
        ...job,
        resolve,
        reject
      };

      this.queue.push(queueJob);
      this.process();
    });
  }

  private async process() {
    if (this.processing || this.activeJobs >= this.maxConcurrent) {
      return;
    }

    const job = this.queue.shift();
    if (!job) {
      return;
    }

    this.processing = true;
    this.activeJobs++;

    try {
      // Job will be processed by the caller
      // This is just a queue manager
      job.resolve(job);
    } catch (error) {
      job.reject(error);
    } finally {
      this.activeJobs--;
      this.processing = false;
      
      // Process next job
      if (this.queue.length > 0) {
        this.process();
      }
    }
  }

  getQueueLength(): number {
    return this.queue.length;
  }

  getActiveJobs(): number {
    return this.activeJobs;
  }
}

export const generationQueue = new GenerationQueue();
